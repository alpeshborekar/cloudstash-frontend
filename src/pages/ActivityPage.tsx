import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import StatusBadge from '../components/StatusBadge';
import useUploadActivity from '../hooks/useUploadActivity';
import type { UploadProgressEvent } from '../types';
import { formatBytes } from '../utils/format';

type StatusFilter = 'all' | 'processing' | 'ready' | 'failed' | 'infected';

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'processing', label: 'Processing' },
  { key: 'ready', label: 'Ready' },
  { key: 'failed', label: 'Failed' },
  { key: 'infected', label: 'Infected' },
];

const STAGE_LABELS: Record<UploadProgressEvent['stage'], string> = {
  queued: 'Queued',
  scanning: 'Scanning for malware',
  thumbnail: 'Generating preview',
  finalising: 'Finalising',
  complete: 'Complete',
  failed: 'Failed',
};

const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const ActivityPage: React.FC = () => {
  const navigate = useNavigate();
  const { files, loading, error, progressMap, wsConnected, fetchActivity } = useUploadActivity();
  const [filter, setFilter] = useState<StatusFilter>('all');

  useEffect(() => {
    fetchActivity();
  }, [fetchActivity]);

  const filteredFiles = filter === 'all' ? files : files.filter((f) => f.status === filter);

  const counts: Record<StatusFilter, number> = {
    all: files.length,
    processing: files.filter((f) => f.status === 'processing').length,
    ready: files.filter((f) => f.status === 'ready').length,
    failed: files.filter((f) => f.status === 'failed').length,
    infected: files.filter((f) => f.status === 'infected').length,
  };

  return (
    <AppLayout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-white">Upload Activity</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor your upload history and real-time processing status
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <span
              className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}
            />
            <span className={wsConnected ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}>
              {wsConnected ? 'Live Updates Active' : 'Connecting…'}
            </span>
          </div>
          <button
            onClick={fetchActivity}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors disabled:opacity-50"
          >
            <svg
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      <div className="flex gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 mb-6 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              filter === f.key
                ? 'bg-indigo-100 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            {f.label}
            {counts[f.key] > 0 && (
              <span
                className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold ${
                  filter === f.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {counts[f.key] > 9 ? '9+' : counts[f.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl text-rose-800 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          {error}
        </div>
      )}

      {loading && files.length === 0 ? (
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 animate-pulse flex items-center gap-4"
            >
              <div className="w-10 h-10 bg-slate-200 dark:bg-slate-800 rounded-xl flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/4" />
              </div>
              <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded-full w-20" />
            </div>
          ))}
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">
          <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-full text-slate-400 dark:text-slate-500 mb-4">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200 mb-1">
            {filter === 'all' ? 'No upload activity yet' : `No ${filter} uploads`}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
            {filter === 'all'
              ? 'Files you upload will appear here with their processing status.'
              : `You have no uploads with "${filter}" status.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFiles.map((file) => {
            const progress = progressMap[file.id];
            const isProcessing = file.status === 'processing';

            return (
              <div
                key={file.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 hover:shadow-sm transition-all"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${
                      file.status === 'ready'
                        ? 'bg-emerald-50 dark:bg-emerald-950/30'
                        : file.status === 'failed' || file.status === 'infected'
                          ? 'bg-rose-50 dark:bg-rose-950/20'
                          : 'bg-amber-50 dark:bg-amber-950/20'
                    }`}
                  >
                    {file.status === 'ready' ? (
                      <svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    ) : file.status === 'failed' ? (
                      <svg className="w-5 h-5 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    ) : file.status === 'infected' ? (
                      <svg className="w-5 h-5 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5 text-amber-500 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                      <button
                        onClick={() => navigate(`/files/${file.id}`)}
                        className="text-sm font-semibold text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors truncate max-w-xs text-left"
                        title={file.name}
                      >
                        {file.name}
                      </button>
                      <StatusBadge status={file.status} />
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 mb-2">
                      <span className="font-mono">{formatBytes(file.sizeBytes)}</span>
                      <span>{formatDate(file.createdAt)}</span>
                    </div>

                    {isProcessing && progress && (
                      <div className="mt-2">
                        <div className="flex justify-between items-center text-xs mb-1.5">
                          <span className="font-semibold text-amber-600 dark:text-amber-400">
                            {STAGE_LABELS[progress.stage] ?? progress.message}
                          </span>
                          <span className="font-mono text-slate-500 dark:text-slate-400">
                            {progress.percent}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-500 dark:bg-amber-400 rounded-full transition-all duration-300"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {isProcessing && !progress && (
                      <div className="mt-2">
                        <div className="flex justify-between items-center text-xs mb-1.5">
                          <span className="font-semibold text-amber-600 dark:text-amber-400">
                            Waiting in queue…
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-400 rounded-full animate-pulse w-1/4" />
                        </div>
                      </div>
                    )}

                    {progress?.error && (
                      <p className="mt-1 text-xs text-rose-500 dark:text-rose-400 font-medium truncate">
                        {progress.error}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
};

export default ActivityPage;
