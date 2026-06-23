import { useState, useCallback } from 'react';
import client from '../api/client';
import type { FileDetail, FileVersion, VersionsResponse } from '../types';

export const useFileDetail = (fileId: string) => {
  const [file, setFile] = useState<FileDetail | null>(null);
  const [versions, setVersions] = useState<FileVersion[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [versionsLoading, setVersionsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await client.get<FileDetail>(`/files/${fileId}`);
      setFile(response.data);
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
          'Failed to load file details',
      );
    } finally {
      setLoading(false);
    }
  }, [fileId]);

  const fetchVersions = useCallback(async () => {
    setVersionsLoading(true);
    try {
      const response = await client.get<VersionsResponse>(`/files/${fileId}/versions`);
      setVersions(response.data.versions);
    } catch (_err: unknown) {
      setVersions([]);
    } finally {
      setVersionsLoading(false);
    }
  }, [fileId]);

  return { file, versions, loading, versionsLoading, error, fetchFile, fetchVersions };
};

export default useFileDetail;
