export interface User {
  id: string;
  email: string;
  storageUsedBytes: string;
  storageQuotaBytes: string;
}

export interface FileItem {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: string;
  status: 'processing' | 'ready' | 'infected' | 'failed';
  thumbnailUrl: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface FileDetail {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: string;
  status: string;
  versionCount: number;
  downloadUrl: string;
  downloadUrlExpiresAt: string;
  thumbnailUrl: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UploadResponse {
  fileId: string;
  name: string;
  sizeBytes: string;
  mimeType: string;
  status: string;
  deduplicated: boolean;
  createdAt: string;
}

export interface StorageSummary {
  usedBytes: string;
  quotaBytes: string;
  usedPercent: number;
  fileCount: number;
}

export interface PaginationInfo {
  nextCursor: string | null;
  hasMore: boolean;
  limit: number;
}

export interface FileListResponse {
  data: FileItem[];
  pagination: PaginationInfo;
}

export interface ShareResult {
  token: string;
  shareUrl: string;
  permission: string;
  expiresAt: string | null;
}

export interface SharedFileResponse {
  file: {
    id: string;
    name: string;
    mimeType: string;
    sizeBytes: string;
    status: string;
    thumbnailUrl: string | null;
    expiresAt: string | null;
    createdAt: string;
  };
  downloadUrl: string;
  downloadUrlExpiresAt: string;
}

export interface FileVersion {
  id: string;
  versionNum: number;
  sizeBytes: string;
  sha256Hash: string;
  downloadUrl: string;
  createdAt: string;
}

export interface VersionsResponse {
  fileId: string;
  versions: FileVersion[];
}

export interface UploadProgressEvent {
  fileId: string;
  stage: 'queued' | 'scanning' | 'thumbnail' | 'finalising' | 'complete' | 'failed';
  percent: number;
  message: string;
  status?: string;
  error?: string;
}
