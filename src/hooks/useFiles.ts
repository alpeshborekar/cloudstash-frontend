import { useState, useCallback } from 'react';
import axios from 'axios';
import client from '../api/client';
import type { FileItem, FileListResponse, StorageSummary, ShareResult, UploadResponse } from '../types';
import { useAuth } from './useAuth';

const MULTIPART_THRESHOLD = 10 * 1024 * 1024; // 10MB
const CHUNK_SIZE = 10 * 1024 * 1024; // 10MB

interface MultipartInitResponse {
  uploadId: string;
  fileId: string;
  storageKey: string;
  chunkUrls: { partNumber: number; url: string }[];
}

export const useFiles = () => {
  const { refreshUser } = useAuth();
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [cursorHistory, setCursorHistory] = useState<(string | null)[]>([null]);
  const [currentCursorIndex, setCurrentCursorIndex] = useState<number>(0);
  const [storageSummary, setStorageSummary] = useState<StorageSummary | null>(null);

  const fetchStorageSummary = useCallback(async () => {
    try {
      const response = await client.get<StorageSummary>('/files/storage');
      setStorageSummary(response.data);
    } catch (err: unknown) {
      console.error('Failed to fetch storage summary:', err);
    }
  }, []);

  const fetchFiles = useCallback(async (cursor: string | null = null, direction: 'next' | 'prev' | 'refresh' = 'refresh') => {
    setLoading(true);
    setError(null);
    try {
      const url = cursor ? `/files?cursor=${cursor}` : '/files';
      const response = await client.get<FileListResponse>(url);
      
      setFiles(response.data.data);
      setNextCursor(response.data.pagination.nextCursor);
      setHasMore(response.data.pagination.hasMore);

      if (direction === 'next') {
        setCursorHistory((prev) => [...prev, cursor]);
        setCurrentCursorIndex((prev) => prev + 1);
      } else if (direction === 'prev') {
        setCurrentCursorIndex((prev) => Math.max(0, prev - 1));
      } else {
        // refresh or initial load
        setCursorHistory([null]);
        setCurrentCursorIndex(0);
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to load files');
    } finally {
      setLoading(false);
    }
  }, []);

  const uploadFile = useCallback(async (file: File) => {
    setUploading(true);
    setUploadProgress(0);
    setError(null);
    try {
      if (file.size <= MULTIPART_THRESHOLD) {
        // Standard single-file upload
        const formData = new FormData();
        formData.append('file', file);

        const response = await client.post<UploadResponse>('/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
              setUploadProgress(percentCompleted);
            }
          },
        });

        // Refresh files list and storage usage
        await fetchFiles(null, 'refresh');
        await fetchStorageSummary();
        await refreshUser();

        return response.data;
      } else {
        // Multipart chunked upload
        const chunkCount = Math.ceil(file.size / CHUNK_SIZE);
        
        // 1. Initialize multipart upload
        const initResponse = await client.post<MultipartInitResponse>('/upload/multipart/init', {
          filename: file.name,
          mimeType: file.type || 'application/octet-stream',
          totalSize: file.size,
          chunkCount: chunkCount,
        });

        const { fileId, chunkUrls } = initResponse.data;

        // 2. Upload each chunk
        const uploadedBytesMap: Record<number, number> = {};
        const parts: { partNumber: number; etag: string }[] = [];

        // Concurrency limit of 3 to avoid overloading the browser/network connection
        const concurrencyLimit = 3;
        let activeUploads = 0;
        let nextIndex = 0;

        const uploadNext = async (): Promise<void> => {
          if (nextIndex >= chunkUrls.length) return;
          
          const chunkUrlObj = chunkUrls[nextIndex++];
          const partNumber = chunkUrlObj.partNumber;
          const url = chunkUrlObj.url;

          const start = (partNumber - 1) * CHUNK_SIZE;
          const end = Math.min(file.size, partNumber * CHUNK_SIZE);
          const chunkBlob = file.slice(start, end);

          activeUploads++;
          try {
            // Upload chunk directly to S3/MinIO using standard axios
            const res = await axios.put(url, chunkBlob, {
              headers: {
                // Must be clean of custom Auth headers
              },
              onUploadProgress: (progressEvent) => {
                uploadedBytesMap[partNumber] = progressEvent.loaded || 0;
                // Calculate overall upload progress
                const totalUploaded = Object.values(uploadedBytesMap).reduce((sum, val) => sum + val, 0);
                const progressPercent = Math.min(99, Math.round((totalUploaded * 100) / file.size));
                setUploadProgress(progressPercent);
              },
            });

            let etag = res.headers.etag;
            if (!etag) {
              etag = res.headers['ETag'] || res.headers['etag'];
            }
            if (!etag) {
              throw new Error(`Failed to retrieve ETag for part ${partNumber}`);
            }

            // Remove double quotes enclosing the ETag
            etag = etag.replace(/"/g, '');

            parts.push({ partNumber, etag });
          } finally {
            activeUploads--;
            // Recursively start next chunk upload if any remain
            await uploadNext();
          }
        };

        // Initialize parallel upload workers up to the concurrency limit
        const workerPromises: Promise<void>[] = [];
        for (let i = 0; i < Math.min(concurrencyLimit, chunkUrls.length); i++) {
          workerPromises.push(uploadNext());
        }
        await Promise.all(workerPromises);

        if (parts.length !== chunkCount) {
          throw new Error('Some file parts failed to upload. Please try again.');
        }

        // Sort parts by part number as required by S3/MinIO
        parts.sort((a, b) => a.partNumber - b.partNumber);

        // 3. Complete multipart upload
        const completeResponse = await client.post<UploadResponse>(`/upload/multipart/${fileId}/complete`, {
          parts: parts,
        });

        // Set to 100% when backend completes finalize logic
        setUploadProgress(100);

        // Refresh files list and storage usage
        await fetchFiles(null, 'refresh');
        await fetchStorageSummary();
        await refreshUser();

        return completeResponse.data;
      }
    } catch (err: unknown) {
      const errData = (err as { response?: { data?: { message?: string; error?: string } } }).response?.data;
      const msg = errData?.message || 'Upload failed. Please check the file type and size.';
      setError(msg);
      throw new Error(msg, { cause: err });
    } finally {
      setUploading(false);
    }
  }, [fetchFiles, fetchStorageSummary, refreshUser]);

  const deleteFile = useCallback(async (id: string) => {
    setError(null);
    try {
      await client.delete(`/files/${id}`);
      
      // Refresh list & storage usage
      // Try to reload current cursor, otherwise reset to top
      const currentCursor = cursorHistory[currentCursorIndex];
      await fetchFiles(currentCursor, 'refresh');
      await fetchStorageSummary();
      await refreshUser();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to delete file';
      setError(msg);
      throw new Error(msg, { cause: err });
    }
  }, [cursorHistory, currentCursorIndex, fetchFiles, fetchStorageSummary, refreshUser]);

  const shareFile = useCallback(async (id: string, permission: 'read' | 'write' = 'read') => {
    try {
      const response = await client.post<ShareResult>(`/files/${id}/share`, {
        permission,
        expiresInSeconds: 86400, // 24 hours
      });
      return response.data;
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to share file';
      throw new Error(msg, { cause: err });
    }
  }, []);

  return {
    files,
    loading,
    uploading,
    uploadProgress,
    error,
    nextCursor,
    hasMore,
    cursorHistory,
    currentCursorIndex,
    storageSummary,
    fetchFiles,
    fetchStorageSummary,
    uploadFile,
    deleteFile,
    shareFile,
  };
};
