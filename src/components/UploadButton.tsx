import React, { useRef, useState } from 'react';
import type { UploadResponse } from '../types';

interface UploadButtonProps {
  onUpload: (file: File) => Promise<UploadResponse>;
  uploading: boolean;
  progress: number;
}

export const UploadButton: React.FC<UploadButtonProps> = ({ onUpload, uploading, progress }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [successInfo, setSuccessInfo] = useState<{ name: string; deduplicated: boolean } | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setSuccessInfo(null);
    setLocalError(null);
    try {
      const result = await onUpload(file);
      setSuccessInfo({
        name: file.name,
        deduplicated: result.deduplicated,
      });
      // Clear success notification after 5 seconds
      setTimeout(() => {
        setSuccessInfo(null);
      }, 5000);
    } catch (err: unknown) {
      setLocalError((err as Error).message || 'Failed to upload file');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="w-full">
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className={`w-full border-2 border-dashed rounded-2xl p-6 transition-all flex flex-col items-center justify-center cursor-pointer ${
          dragActive
            ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20'
            : 'border-slate-300 dark:border-slate-800 hover:border-indigo-600 dark:hover:border-indigo-500 bg-white dark:bg-slate-900'
        }`}
        onClick={onButtonClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFileChange}
          disabled={uploading}
        />
        
        <div className="p-4 bg-indigo-50 dark:bg-indigo-950/40 rounded-full text-indigo-600 dark:text-indigo-400 mb-3">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </div>

        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 text-center mb-1">
          {uploading ? 'Uploading your file...' : 'Drag & drop a file here, or click to browse'}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
          Any file types are accepted (deduplicated automatically)
        </p>

        {uploading && (
          <div className="w-full max-w-xs mt-4">
            <div className="flex justify-between items-center text-xs mb-1.5 font-medium text-slate-500 dark:text-slate-400">
              <span>Progress</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-150"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>

      {/* Upload Feedback */}
      {successInfo && (
        <div className="mt-4 p-3.5 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 rounded-xl flex items-center justify-between shadow-sm animate-fade-in">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-emerald-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 truncate max-w-[200px] md:max-w-sm">
              Successfully uploaded {successInfo.name}
            </span>
            {successInfo.deduplicated && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/80 animate-pulse">
                ⚡ Deduplicated
              </span>
            )}
          </div>
        </div>
      )}

      {localError && (
        <div className="mt-4 p-3.5 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl flex items-center gap-2 text-rose-800 dark:text-rose-400 text-xs font-medium animate-fade-in">
          <svg className="w-5 h-5 text-rose-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{localError}</span>
        </div>
      )}
    </div>
  );
};

export default UploadButton;
