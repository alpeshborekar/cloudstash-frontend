import React, { useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useFiles } from '../hooks/useFiles';
import AppLayout from '../components/AppLayout';
import StorageBar from '../components/StorageBar';
import UploadButton from '../components/UploadButton';
import FileTable from '../components/FileTable';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const {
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
  } = useFiles();

  useEffect(() => {
    fetchFiles(null, 'refresh');
    fetchStorageSummary();
  }, [fetchFiles, fetchStorageSummary]);

  const handleNextPage = () => {
    if (hasMore && nextCursor) {
      fetchFiles(nextCursor, 'next');
    }
  };

  const handlePrevPage = () => {
    if (currentCursorIndex > 0) {
      const prevCursor = cursorHistory[currentCursorIndex - 1];
      fetchFiles(prevCursor, 'prev');
    }
  };

  return (
    <AppLayout>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="md:col-span-2">
          <StorageBar summary={storageSummary} loading={loading && !storageSummary} />
        </div>

        <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex flex-col justify-center shadow-sm hover:shadow-md transition-shadow">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
            Active Session
          </h3>
          <p className="text-sm font-bold text-slate-800 dark:text-white truncate">
            {user?.email}
          </p>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
            Logged in successfully with Secure Token
          </p>
        </div>
      </div>

      <div className="mb-8">
        <UploadButton
          onUpload={uploadFile}
          uploading={uploading}
          progress={uploadProgress}
        />
      </div>

      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-base font-bold text-slate-800 dark:text-white">My Files</h2>
          {error && (
            <span className="text-xs text-rose-600 dark:text-rose-400 font-semibold bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 px-3 py-1 rounded-xl">
              Error loading: {error}
            </span>
          )}
        </div>

        <FileTable
          files={files}
          loading={loading}
          onDelete={deleteFile}
          onShare={shareFile}
        />
      </div>

      {files.length > 0 && (
        <div className="flex justify-between items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-6 py-4 rounded-2xl shadow-sm">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Page {currentCursorIndex + 1}
          </span>
          <div className="flex gap-2">
            <button
              onClick={handlePrevPage}
              disabled={currentCursorIndex === 0 || loading}
              className="px-4 py-2 border border-slate-200 dark:border-slate-850 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
              </svg>
              Previous
            </button>
            <button
              onClick={handleNextPage}
              disabled={!hasMore || loading}
              className="px-4 py-2 border border-slate-200 dark:border-slate-850 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
            >
              Next
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </AppLayout>
  );
};

export default Dashboard;
