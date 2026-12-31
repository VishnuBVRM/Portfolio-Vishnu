import { workspaceFetch } from './googleWorkspaceAuth';

export {
  GOOGLE_DRIVE_SCOPES,
  WorkspaceAuthError as DriveAuthError,
  clearWorkspaceSession as clearDriveSession,
  connectGoogleWorkspace as connectGoogleDrive,
  getWorkspaceAccessToken as getDriveAccessToken,
  getWorkspaceAccountEmail as getDriveAccountEmail,
} from './googleWorkspaceAuth';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  iconLink?: string;
  parents?: string[];
  trashed?: boolean;
}

export interface DriveListResult {
  files: DriveFileItem[];
  nextPageToken?: string;
}

const escapeDriveQuery = (value: string): string =>
  value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

export const listDriveFiles = async (options?: {
  search?: string;
  folderId?: string;
  pageToken?: string;
  pageSize?: number;
  accessToken?: string;
}): Promise<DriveListResult> => {
  const conditions: string[] = ['trashed = false'];
  if (options?.folderId) {
    conditions.push(`'${escapeDriveQuery(options.folderId)}' in parents`);
  }
  if (options?.search && options.search.trim()) {
    conditions.push(`name contains '${escapeDriveQuery(options.search.trim())}'`);
  }

  const params = new URLSearchParams({
    q: conditions.join(' and '),
    pageSize: String(options?.pageSize ?? 25),
    orderBy: 'folder,modifiedTime desc',
    fields:
      'nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,iconLink,parents,trashed)',
  });
  if (options?.pageToken) {
    params.set('pageToken', options.pageToken);
  }

  const res = await workspaceFetch(
    `${DRIVE_API_BASE}/files?${params.toString()}`,
    { method: 'GET' },
    'Google Drive',
    options?.accessToken
  );
  const data = (await res.json()) as DriveListResult;
  return {
    files: Array.isArray(data.files) ? data.files : [],
    nextPageToken: data.nextPageToken,
  };
};

export const createDriveFolder = async (
  name: string,
  parentId?: string
): Promise<DriveFileItem> => {
  const metadata: Record<string, unknown> = {
    name: name.trim(),
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) {
    metadata.parents = [parentId];
  }

  const res = await workspaceFetch(
    `${DRIVE_API_BASE}/files?fields=id,name,mimeType,modifiedTime,webViewLink`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(metadata),
    },
    'Google Drive'
  );
  return (await res.json()) as DriveFileItem;
};

export const uploadFileToDrive = async (
  blob: Blob,
  name: string,
  mimeType: string,
  parentId?: string
): Promise<DriveFileItem> => {
  const metadata: Record<string, unknown> = {
    name,
    mimeType,
  };
  if (parentId) {
    metadata.parents = [parentId];
  }

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', blob, name);

  const res = await workspaceFetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink,iconLink`,
    {
      method: 'POST',
      body: form,
    },
    'Google Drive'
  );
  return (await res.json()) as DriveFileItem;
};

export const uploadJsonBackupToDrive = async (
  filename: string,
  jsonContent: string
): Promise<DriveFileItem> => {
  const blob = new Blob([jsonContent], { type: 'application/json' });
  return uploadFileToDrive(blob, filename, 'application/json');
};

export const renameDriveFile = async (
  fileId: string,
  newName: string
): Promise<DriveFileItem> => {
  const res = await workspaceFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,modifiedTime,webViewLink,iconLink`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim() }),
    },
    'Google Drive'
  );
  return (await res.json()) as DriveFileItem;
};

export const deleteDriveFile = async (fileId: string): Promise<void> => {
  await workspaceFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`,
    { method: 'DELETE' },
    'Google Drive'
  );
};

export const downloadDriveFileBlob = async (fileId: string): Promise<Blob> => {
  const res = await workspaceFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`,
    { method: 'GET' },
    'Google Drive'
  );
  return res.blob();
};
