import { useState, useCallback, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import client from '../api/client';
import type { FileItem, FileListResponse, UploadProgressEvent } from '../types';

export const useUploadActivity = () => {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState<Record<string, UploadProgressEvent>>({});
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const socketRef = useRef<Socket | null>(null);
  const subscribedRef = useRef<Set<string>>(new Set());

  const fetchActivity = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await client.get<FileListResponse>('/files?limit=50');
      setFiles(response.data.data);
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
          'Failed to load activity',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('cloudstash_token');
    if (!token) return;

    const socket = io('http://localhost:3000', {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => setWsConnected(true));

    socket.on('disconnect', () => {
      setWsConnected(false);
      subscribedRef.current.clear();
    });

    socket.on('file:progress', (event: UploadProgressEvent) => {
      setProgressMap((prev) => ({ ...prev, [event.fileId]: event }));
      if (event.status === 'ready' || event.status === 'failed' || event.status === 'infected') {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === event.fileId ? { ...f, status: event.status as FileItem['status'] } : f,
          ),
        );
      }
    });

    return () => {
      socket.disconnect();
      subscribedRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !wsConnected) return;
    files
      .filter((f) => f.status === 'processing')
      .forEach((f) => {
        if (!subscribedRef.current.has(f.id)) {
          socket.emit('subscribe:file', { fileId: f.id });
          subscribedRef.current.add(f.id);
        }
      });
  }, [files, wsConnected]);

  return { files, loading, error, progressMap, wsConnected, fetchActivity };
};

export default useUploadActivity;
