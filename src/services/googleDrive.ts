import {
  GoogleAuthProvider,
  User,
  linkWithPopup,
  reauthenticateWithPopup,
  signInWithPopup,
} from 'firebase/auth';
import { auth } from '../lib/firebase';

export const GOOGLE_DRIVE_SCOPES: string[] = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
];

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

// Strictly in-memory token cache — never persist OAuth tokens to localStorage or sessionStorage.
let cachedDriveAccessToken: string | null = null;
let cachedDriveAccountEmail: string | null = null;

export class DriveAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = 'DriveAuthError';
    this.status = status;
  }
}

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

const buildDriveProvider = (): GoogleAuthProvider => {
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_DRIVE_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
};

export const getDriveAccessToken = (): string | null => cachedDriveAccessToken;

export const getDriveAccountEmail = (): string | null => cachedDriveAccountEmail;

export const clearDriveSession = (): void => {
  cachedDriveAccessToken = null;
  cachedDriveAccountEmail = null;
};

/**
 * Connects Google Drive via popup and captures the OAuth access token in memory.
 * Preserves the owner's Email/Password sign-in when linking Google to the existing account.
 */
export const connectGoogleDrive = async (): Promise<{
  user: User;
  accessToken: string;
  email: string;
}> => {
  const provider = buildDriveProvider();
  const currentUser = auth.currentUser;

  let result;
  if (currentUser) {
    const hasGoogleLinked = currentUser.providerData.some(
      (p) => p.providerId === 'google.com'
    );
    if (hasGoogleLinked) {
      result = await reauthenticateWithPopup(currentUser, provider);
    } else {
      try {
        result = await linkWithPopup(currentUser, provider);
      } catch (err: unknown) {
        const code =
          err && typeof err === 'object' && 'code' in err
            ? String((err as { code: unknown }).code)
            : '';
        if (code === 'auth/provider-already-linked') {
          result = await reauthenticateWithPopup(currentUser, provider);
        } else if (code === 'auth/credential-already-in-use') {
          // Google account already exists separately — re-authenticate or sign in with Google
          result = await reauthenticateWithPopup(currentUser, provider);
        } else {
          throw err;
        }
      }
    }
  } else {
    result = await signInWithPopup(auth, provider);
  }

  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Could not obtain a Google Drive access token. Please try again.');
  }

  cachedDriveAccessToken = credential.accessToken;
  const googleProviderInfo = result.user.providerData.find((p) => p.providerId === 'google.com');
  cachedDriveAccountEmail = googleProviderInfo?.email || result.user.email || '';

  return {
    user: result.user,
    accessToken: cachedDriveAccessToken,
    email: cachedDriveAccountEmail,
  };
};

const requireToken = (explicitToken?: string): string => {
  const token = explicitToken || cachedDriveAccessToken;
  if (!token) {
    throw new DriveAuthError('Please connect your Google Drive account first.', 401);
  }
  return token;
};

const driveFetch = async (url: string, init: RequestInit = {}, explicitToken?: string): Promise<Response> => {
  const token = requireToken(explicitToken);
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    clearDriveSession();
    throw new DriveAuthError('Your Google Drive session expired. Please reconnect.', 401);
  }
  if (!res.ok) {
    let message = `Google Drive request failed (${res.status}).`;
    try {
      const errJson = (await res.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      /* ignore non-JSON error body */
    }
    throw new Error(message);
  }
  return res;
};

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

  const res = await driveFetch(
    `${DRIVE_API_BASE}/files?${params.toString()}`,
    { method: 'GET' },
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

  const res = await driveFetch(`${DRIVE_API_BASE}/files?fields=id,name,mimeType,modifiedTime,webViewLink`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metadata),
  });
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

  const res = await driveFetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink,iconLink`,
    {
      method: 'POST',
      body: form,
    }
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
  const res = await driveFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,modifiedTime,webViewLink,iconLink`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim() }),
    }
  );
  return (await res.json()) as DriveFileItem;
};

export const deleteDriveFile = async (fileId: string): Promise<void> => {
  await driveFetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
  });
};

export const downloadDriveFileBlob = async (fileId: string): Promise<Blob> => {
  const res = await driveFetch(
    `${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`,
    { method: 'GET' }
  );
  return res.blob();
};
