import React, { useEffect, useState } from 'react';
import AppLayout from '../components/AppLayout';
import StorageBar from '../components/StorageBar';
import client from '../api/client';
import type { StorageSummary, FileItem, FileListResponse } from '../types';
import { formatBytes } from '../utils/format';

const getFileCategory = (mimeType: string): string => {
  const t = mimeType.toLowerCase();
  if (t.startsWith('image/')) return 'Images';
  if (t.startsWith('video/')) return 'Videos';
  if (t.startsWith('audio/')) return 'Audio';
  if (t.includes('pdf') || t.startsWith('text/') || t.includes('word') || t.includes('document') || t.includes('sheet') || t.includes('presentation'))
    return 'Documents';
  if (t.includes('zip') || t.includes('tar') || t.includes('rar') || t.includes('gzip') || t.includes('7z'))
    return 'Archives';
  return 'Other';
};

const CATEGORY_COLORS: Record<string, { bg: string; bar: string }> = {
  Images:    { bg: 'bg-emerald-100 dark:bg-emerald-950/40', bar: '#10b981' },
  Videos:    { bg: 'bg-rose-100 dark:bg-rose-950/40',    bar: '#f43f5e' },
  Audio:     { bg: 'bg-amber-100 dark:bg-amber-950/40',  bar: '#f59e0b' },
  Documents: { bg: 'bg-indigo-100 dark:bg-indigo-950/40', bar: '#6366f1' },
  Archives:  { bg: 'bg-yellow-100 dark:bg-yellow-950/40', bar: '#d97706' },
  Other:     { bg: 'bg-slate-100 dark:bg-slate-800',     bar: '#94a3b8' },
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Images: (
    <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  Videos: (
    <svg className="w-4 h-4 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
  Audio: (
    <svg className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
    </svg>
  ),
  Documents: (
    <svg className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  Archives: (
    <svg className="w-4 h-4 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
    </svg>
  ),
  Other: (
    <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
    </svg>
  ),
};

interface DonutChartProps {
  usedPercent: number;
}

const DonutChart: React.FC<DonutChartProps> = ({ usedPercent }) => {
  const size = 200;
  const center = size / 2;
  const radius = size / 2 - 22;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, usedPercent));
  const strokeDashoffset = circumference * (1 - clamped / 100);
  const strokeColor =
    clamped >= 95 ? '#ef4444' : clamped >= 80 ? '#f59e0b' : '#6366f1';
  const bgColor = '#e2e8f0';

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={bgColor}
        strokeWidth="20"
        className="text-slate-200 dark:text-slate-700"
      />
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={strokeColor}
        strokeWidth="20"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        transform={`rotate(-90 ${center} ${center})`}
        style={{ transition: 'stroke-dashoffset 0.8s ease-in-out' }}
      />
      <text
        x={center}
        y={center - 10}
        textAnchor="middle"
        style={{
          fontSize: '30px',
          fontWeight: '800',
          fill: strokeColor,
          fontFamily: 'Inter, sans-serif',
        }}
      >
        {Math.round(clamped)}%
      </text>
      <text
        x={center}
        y={center + 14}
        textAnchor="middle"
        style={{
          fontSize: '11px',
          fontWeight: '500',
          fill: '#94a3b8',
          fontFamily: 'Inter, sans-serif',
        }}
      >
        of quota used
      </text>
    </svg>
  );
};

interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  accent: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, sub, icon, accent }) => (
  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
    <div className={`inline-flex p-2.5 rounded-xl mb-3 ${accent}`}>{icon}</div>
    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
      {label}
    </p>
    <p className="text-xl font-black text-slate-800 dark:text-white leading-tight">{value}</p>
    {sub && <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{sub}</p>}
  </div>
);

const AnalyticsPage: React.FC = () => {
  const [summary, setSummary] = useState<StorageSummary | null>(null);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [summaryRes, filesRes] = await Promise.all([
          client.get<StorageSummary>('/files/storage'),
          client.get<FileListResponse>('/files?limit=50'),
        ]);
        setSummary(summaryRes.data);
        setFiles(filesRes.data.data);
      } catch (_err: unknown) {
        setError('Failed to load analytics data. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const typeBreakdown = files.reduce<Record<string, number>>((acc, f) => {
    const cat = getFileCategory(f.mimeType);
    acc[cat] = (acc[cat] ?? 0) + 1;
    return acc;
  }, {});

  const sortedCategories = Object.entries(typeBreakdown).sort((a, b) => b[1] - a[1]);
  const totalFiles = sortedCategories.reduce((s, [, n]) => s + n, 0);

  const remainingBytes =
    summary
      ? (BigInt(summary.quotaBytes) - BigInt(summary.usedBytes)).toString()
      : '0';

  if (loading) {
    return (
      <AppLayout>
        <div className="mb-6 animate-pulse">
          <div className="h-7 bg-slate-200 dark:bg-slate-800 rounded w-48 mb-2" />
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-72" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 animate-pulse">
              <div className="w-10 h-10 bg-slate-200 dark:bg-slate-800 rounded-xl mb-3" />
              <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-16 mb-2" />
              <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-24" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 h-64 animate-pulse" />
          ))}
        </div>
      </AppLayout>
    );
  }

  if (error || !summary) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center">
          <div className="p-4 bg-rose-50 dark:bg-rose-950/20 rounded-full text-rose-500 mb-4">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-xs font-bold text-white transition-colors"
          >
            Retry
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-800 dark:text-white">Storage Analytics</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Overview of your CloudStash storage usage and file distribution
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Total Files"
          value={summary.fileCount.toString()}
          sub="files stored"
          accent="bg-indigo-50 dark:bg-indigo-950/40"
          icon={
            <svg className="w-5 h-5 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
          }
        />
        <StatCard
          label="Storage Used"
          value={formatBytes(summary.usedBytes)}
          sub={`${summary.usedPercent < 0.01 && summary.usedPercent > 0 ? '<0.01' : summary.usedPercent}% of quota`}
          accent="bg-amber-50 dark:bg-amber-950/30"
          icon={
            <svg className="w-5 h-5 text-amber-600 dark:text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
            </svg>
          }
        />
        <StatCard
          label="Remaining"
          value={formatBytes(remainingBytes)}
          sub={`${Math.round((100 - summary.usedPercent) * 100) / 100}% remaining`}
          accent="bg-emerald-50 dark:bg-emerald-950/30"
          icon={
            <svg className="w-5 h-5 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatCard
          label="Total Quota"
          value={formatBytes(summary.quotaBytes)}
          sub="maximum storage"
          accent="bg-slate-100 dark:bg-slate-800"
          icon={
            <svg className="w-5 h-5 text-slate-600 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
            </svg>
          }
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6 flex flex-col items-center justify-center">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-5 self-start">
            Storage Usage
          </h2>
          <DonutChart usedPercent={summary.usedPercent} />
          <div className="mt-5 flex items-center gap-8">
            <div className="text-center">
              <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">
                Used
              </p>
              <p className="text-base font-bold text-slate-800 dark:text-white">
                {formatBytes(summary.usedBytes)}
              </p>
            </div>
            <div className="w-px h-8 bg-slate-200 dark:bg-slate-700" />
            <div className="text-center">
              <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">
                Total
              </p>
              <p className="text-base font-bold text-slate-800 dark:text-white">
                {formatBytes(summary.quotaBytes)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6">
          <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-5">
            File Type Distribution
          </h2>
          {sortedCategories.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">No files uploaded yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedCategories.map(([cat, count]) => {
                const pct = totalFiles > 0 ? Math.round((count / totalFiles) * 100) : 0;
                const colors = CATEGORY_COLORS[cat] ?? CATEGORY_COLORS['Other'];
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <div className={`p-1 rounded-md ${colors.bg}`}>
                          {CATEGORY_ICONS[cat] ?? CATEGORY_ICONS['Other']}
                        </div>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {cat}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {count} file{count !== 1 ? 's' : ''}
                        </span>
                        <span className="text-xs font-bold text-slate-600 dark:text-slate-300 w-8 text-right">
                          {pct}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, backgroundColor: colors.bar }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-6">
        <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
          Storage Detail
        </h2>
        <StorageBar summary={summary} />
      </div>
    </AppLayout>
  );
};

export default AnalyticsPage;
