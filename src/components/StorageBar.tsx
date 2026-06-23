import React from 'react';
import type { StorageSummary } from '../types';
import { formatBytes } from '../utils/format';

interface StorageBarProps {
  summary: StorageSummary | null;
  loading?: boolean;
}

export const StorageBar: React.FC<StorageBarProps> = ({ summary, loading = false }) => {
  if (loading || !summary) {
    return (
      <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl animate-pulse">
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/4 mb-4"></div>
        <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded mb-2 w-full"></div>
        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-2/3"></div>
      </div>
    );
  }

  const { usedBytes, quotaBytes, usedPercent, fileCount } = summary;
  
  // Decide color scale based on storage consumption
  let progressColor = 'bg-indigo-600 dark:bg-indigo-500';
  if (usedPercent >= 95) {
    progressColor = 'bg-rose-500';
  } else if (usedPercent >= 80) {
    progressColor = 'bg-amber-500';
  }

  return (
    <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
      <div className="flex justify-between items-center mb-3">
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Storage Used
        </span>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {usedPercent < 0.01 && usedPercent > 0 ? '<0.01' : usedPercent}% Filled
        </span>
      </div>
      
      {/* Progress Bar Container */}
      <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-3">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${progressColor}`}
          style={{ width: `${Math.min(100, Math.max(0, usedPercent))}%` }}
        ></div>
      </div>

      <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400 font-medium">
        <div>
          <span className="text-slate-800 dark:text-slate-200 font-semibold">{formatBytes(usedBytes)}</span>
          {' '}of{' '}
          <span className="text-slate-800 dark:text-slate-200 font-semibold">{formatBytes(quotaBytes)}</span>
        </div>
        <div className="bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
          <span className="text-slate-800 dark:text-slate-200 font-semibold">{fileCount}</span> files
        </div>
      </div>
    </div>
  );
};

export default StorageBar;
