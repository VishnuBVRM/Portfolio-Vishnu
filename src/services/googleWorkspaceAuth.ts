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

export const GMAIL_SCOPES: string[] = [
  'https://mail.google.com/',
  'https://www.googleapis.com/auth/gmail.addons.current.action.compose',
  'https://www.googleapis.com/auth/gmail.addons.current.message.action',
  'https://www.googleapis.com/auth/gmail.addons.current.message.metadata',
  'https://www.googleapis.com/auth/gmail.addons.current.message.readonly',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.insert',
  'https://www.googleapis.com/auth/gmail.labels',
  'https://www.googleapis.com/auth/gmail.metadata',
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.settings.basic',
  'https://www.googleapis.com/auth/gmail.settings.sharing',
];

export const GOOGLE_WORKSPACE_SCOPES: string[] = [
  ...GOOGLE_DRIVE_SCOPES,
  ...GMAIL_SCOPES,
];

// Strictly in-memory token cache — never persist OAuth tokens in localStorage or sessionStorage.
let cachedAccessToken: string | null = null;
let cachedAccountEmail: string | null = null;

export class WorkspaceAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = 'WorkspaceAuthError';
    this.status = status;
  }
}

const buildWorkspaceProvider = (): GoogleAuthProvider => {
  const provider = new GoogleAuthProvider();
  for (const scope of GOOGLE_WORKSPACE_SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
};

export const getWorkspaceAccessToken = (): string | null => cachedAccessToken;

export const getWorkspaceAccountEmail = (): string | null => cachedAccountEmail;

export const clearWorkspaceSession = (): void => {
  cachedAccessToken = null;
  cachedAccountEmail = null;
};

/**
 * Connects Google Workspace (Google Drive + Gmail) via popup and caches the OAuth
 * access token strictly in memory. Preserves Email/Password sign-in when linking.
 */
export const connectGoogleWorkspace = async (): Promise<{
  user: User;
  accessToken: string;
  email: string;
}> => {
  const provider = buildWorkspaceProvider();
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
        if (code === 'auth/provider-already-linked' || code === 'auth/credential-already-in-use') {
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
    throw new Error('Could not obtain a Google Workspace access token. Please try again.');
  }

  cachedAccessToken = credential.accessToken;
  const googleProviderInfo = result.user.providerData.find((p) => p.providerId === 'google.com');
  cachedAccountEmail = googleProviderInfo?.email || result.user.email || '';

  return {
    user: result.user,
    accessToken: cachedAccessToken,
    email: cachedAccountEmail,
  };
};

export const workspaceFetch = async (
  url: string,
  init: RequestInit = {},
  serviceName = 'Google Workspace',
  explicitToken?: string
): Promise<Response> => {
  const token = explicitToken || cachedAccessToken;
  if (!token) {
    throw new WorkspaceAuthError(`Please connect your Google account to use ${serviceName}.`, 401);
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    clearWorkspaceSession();
    throw new WorkspaceAuthError(`Your ${serviceName} session expired. Please reconnect.`, 401);
  }
  if (!res.ok) {
    let message = `${serviceName} request failed (${res.status}).`;
    try {
      const errJson = (await res.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      /* ignore non-JSON body */
    }
    throw new Error(message);
  }
  return res;
};
