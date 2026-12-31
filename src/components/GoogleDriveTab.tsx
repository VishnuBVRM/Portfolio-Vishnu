import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  File as FileIcon,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
  DatabaseBackup,
} from 'lucide-react';
import {
  DriveAuthError,
  DriveFileItem,
  clearDriveSession,
  connectGoogleDrive,
  createDriveFolder,
  deleteDriveFile,
  downloadDriveFileBlob,
  getDriveAccessToken,
  getDriveAccountEmail,
  listDriveFiles,
  renameDriveFile,
  uploadFileToDrive,
  uploadJsonBackupToDrive,
} from '../services/googleDrive';
import { usePortfolio } from '../context/PortfolioContext';

const formatBytes = (sizeStr?: string): string => {
  if (!sizeStr) return '—';
  const bytes = Number(sizeStr);
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

const formatModifiedDate = (iso?: string): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const isFolder = (item: DriveFileItem): boolean =>
  item.mimeType === 'application/vnd.google-apps.folder';

const isGoogleWorkspaceNative = (mimeType: string): boolean =>
  mimeType.startsWith('application/vnd.google-apps.');

const renderFileIcon = (item: DriveFileItem) => {
  if (isFolder(item)) return <Folder className="w-4 h-4 text-amber-400 shrink-0" />;
  if (item.mimeType.startsWith('image/')) return <ImageIcon className="w-4 h-4 text-cyan-400 shrink-0" />;
  if (item.mimeType.includes('pdf') || item.mimeType.includes('document') || item.mimeType.includes('text')) {
    return <FileText className="w-4 h-4 text-indigo-400 shrink-0" />;
  }
  return <FileIcon className="w-4 h-4 text-slate-400 shrink-0" />;
};

interface PendingConfirmAction {
  type: 'delete' | 'rename';
  file: DriveFileItem;
  newName?: string;
}

export const GoogleDriveTab: React.FC = () => {
  const { getBackupJson, showToast } = usePortfolio();

  const [isConnected, setIsConnected] = useState<boolean>(() => Boolean(getDriveAccessToken()));
  const [driveEmail, setDriveEmail] = useState<string>(() => getDriveAccountEmail() || '');
  const [isConnecting, setIsConnecting] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [folderStack, setFolderStack] = useState<{ id: string; name: string }[]>([]);
  const currentFolderId = folderStack.length > 0 ? folderStack[folderStack.length - 1].id : undefined;

  const [isUploading, setIsUploading] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [lastBackupLink, setLastBackupLink] = useState<{ name: string; url?: string } | null>(null);

  // Create folder inline form
  const [showFolderPrompt, setShowFolderPrompt] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  // Rename / Delete explicit confirmation modal state
  const [renameTarget, setRenameTarget] = useState<DriveFileItem | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);
  const [isExecutingAction, setIsExecutingAction] = useState(false);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const fetchFiles = useCallback(
    async (opts?: { pageToken?: string; append?: boolean; search?: string; folderId?: string }) => {
      const append = Boolean(opts?.append);
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoadingFiles(true);
      }
      setErrorMessage(null);
      try {
        const res = await listDriveFiles({
          search: opts?.search ?? activeSearch,
          folderId: opts?.folderId ?? currentFolderId,
          pageToken: opts?.pageToken,
          pageSize: 25,
        });
        setFiles((prev) => (append ? [...prev, ...res.files] : res.files));
        setNextPageToken(res.nextPageToken);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          setIsConnected(false);
          setDriveEmail('');
          setFiles([]);
          setAuthNotice(err.message);
        } else {
          setErrorMessage(err instanceof Error ? err.message : 'Unable to load Google Drive files.');
        }
      } finally {
        setIsLoadingFiles(false);
        setIsLoadingMore(false);
      }
    },
    [activeSearch, currentFolderId]
  );

  useEffect(() => {
    if (isConnected) {
      void fetchFiles({ search: activeSearch, folderId: currentFolderId });
    }
  }, [isConnected, activeSearch, currentFolderId, fetchFiles]);

  const handleConnect = async () => {
    setIsConnecting(true);
    setAuthNotice(null);
    setErrorMessage(null);
    try {
      const res = await connectGoogleDrive();
      setDriveEmail(res.email);
      setIsConnected(true);
      showToast('Google Drive connected!', 'success');
    } catch (err) {
      console.error('Google Drive connection failed:', err);
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthNotice('Sign-in was cancelled. Click the button again to connect Google Drive.');
      } else if (code === 'auth/popup-blocked') {
        setAuthNotice('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
      } else if (code === 'auth/account-exists-with-different-credential') {
        setAuthNotice('That Google account is linked to a different sign-in method.');
      } else {
        setAuthNotice(
          err instanceof Error ? err.message : 'Could not connect Google Drive. Please try again.'
        );
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = () => {
    clearDriveSession();
    setIsConnected(false);
    setDriveEmail('');
    setFiles([]);
    setNextPageToken(undefined);
    setFolderStack([]);
    setActiveSearch('');
    setSearchInput('');
    setLastBackupLink(null);
    showToast('Disconnected Google Drive session.', 'info');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploading(true);
    setErrorMessage(null);
    try {
      await uploadFileToDrive(
        file,
        file.name,
        file.type || 'application/octet-stream',
        currentFolderId
      );
      showToast(`Uploaded "${file.name}" to Google Drive.`, 'success');
      await fetchFiles();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setIsConnected(false);
        setAuthNotice(err.message);
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'File upload failed.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleBackupPortfolio = async () => {
    setIsBackingUp(true);
    setErrorMessage(null);
    setLastBackupLink(null);
    try {
      const jsonStr = getBackupJson();
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `vishnu_portfolio_backup_${dateStr}.json`;
      const created = await uploadJsonBackupToDrive(filename, jsonStr);
      setLastBackupLink({ name: created.name, url: created.webViewLink });
      showToast(`Portfolio backup "${created.name}" saved to Google Drive!`, 'success');
      await fetchFiles();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setIsConnected(false);
        setAuthNotice(err.message);
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Portfolio backup upload failed.');
      }
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleCreateFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) return;
    setIsCreatingFolder(true);
    setErrorMessage(null);
    try {
      await createDriveFolder(clean, currentFolderId);
      setNewFolderName('');
      setShowFolderPrompt(false);
      showToast(`Folder "${clean}" created in Google Drive.`, 'success');
      await fetchFiles();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setIsConnected(false);
        setAuthNotice(err.message);
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Failed to create folder.');
      }
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleDownload = async (item: DriveFileItem) => {
    if (isGoogleWorkspaceNative(item.mimeType)) {
      if (item.webViewLink) {
        showToast('Google Workspace files open directly in Google Drive.', 'info');
      }
      return;
    }
    try {
      const blob = await downloadDriveFileBlob(item.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Downloaded "${item.name}".`, 'success');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setIsConnected(false);
        setAuthNotice(err.message);
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Download failed.');
      }
    }
  };

  const handleConfirmAction = async () => {
    if (!pendingConfirm) return;
    setIsExecutingAction(true);
    setErrorMessage(null);
    try {
      if (pendingConfirm.type === 'delete') {
        await deleteDriveFile(pendingConfirm.file.id);
        showToast(`Deleted "${pendingConfirm.file.name}" from Google Drive.`, 'info');
      } else if (pendingConfirm.type === 'rename' && pendingConfirm.newName) {
        await renameDriveFile(pendingConfirm.file.id, pendingConfirm.newName);
        showToast(`Renamed to "${pendingConfirm.newName}".`, 'success');
      }
      setPendingConfirm(null);
      setRenameTarget(null);
      await fetchFiles();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setIsConnected(false);
        setAuthNotice(err.message);
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Action failed.');
      }
      setPendingConfirm(null);
    } finally {
      setIsExecutingAction(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4">
        <div className="max-w-md w-full rounded-2xl bg-slate-950 border border-slate-800 p-8 text-center space-y-5 shadow-xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center">
            <HardDrive className="w-7 h-7 text-indigo-400" />
          </div>
          <div className="space-y-2">
            <h4 className="text-lg font-bold text-white font-mono">Connect Google Drive</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Sign in with Google to browse your Google Drive files, upload resumes and certificates, organize folders, and save portfolio backups directly to your Drive.
            </p>
          </div>

          {authNotice && (
            <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-xs text-left leading-relaxed">
              {authNotice}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleConnect()}
            disabled={isConnecting}
            className="w-full h-11 px-4 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-70 text-[#1f1f1f] border border-[#747775] font-medium text-sm transition flex items-center justify-center gap-3 shadow-sm cursor-pointer"
          >
            {isConnecting ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
            ) : (
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="w-5 h-5 shrink-0"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
                <path fill="none" d="M0 0h48v48H0z" />
              </svg>
            )}
            <span>{isConnecting ? 'Connecting…' : 'Sign in with Google'}</span>
          </button>

          <p className="text-[11px] text-slate-500">
            Access tokens stay in memory only and clear automatically when you disconnect or sign out.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h4 className="text-base font-bold text-white font-mono flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-cyan-400" />
            <span>Google Drive Storage</span>
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            {driveEmail ? `Connected as ${driveEmail}` : 'Google Drive connected'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isBackingUp}
            onClick={() => void handleBackupPortfolio()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-slate-950 font-bold text-xs transition"
          >
            <DatabaseBackup className="w-3.5 h-3.5" />
            <span>{isBackingUp ? 'Backing up…' : 'Backup Portfolio JSON'}</span>
          </button>

          <button
            type="button"
            disabled={isUploading}
            onClick={() => uploadInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold transition"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{isUploading ? 'Uploading…' : 'Upload File'}</span>
          </button>
          <input
            ref={uploadInputRef}
            type="file"
            className="hidden"
            onChange={(e) => void handleUploadFile(e)}
          />

          <button
            type="button"
            onClick={() => setShowFolderPrompt((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition border border-slate-700"
          >
            <FolderPlus className="w-3.5 h-3.5 text-amber-400" />
            <span>New Folder</span>
          </button>

          <button
            type="button"
            onClick={handleDisconnect}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 text-xs font-semibold transition border border-slate-800"
            title="Disconnect Google Drive"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Disconnect</span>
          </button>
        </div>
      </div>

      {/* Inline Backup Confirmation Banner */}
      {lastBackupLink && (
        <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 text-xs flex flex-wrap items-center justify-between gap-2">
          <span>Saved backup "{lastBackupLink.name}" to your Google Drive.</span>
          {lastBackupLink.url && (
            <a
              href={lastBackupLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:underline"
            >
              <span>Open in Drive</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {/* New Folder Form */}
      {showFolderPrompt && (
        <form
          onSubmit={(e) => void handleCreateFolderSubmit(e)}
          className="p-3 rounded-xl bg-slate-950 border border-amber-500/30 flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            required
            autoFocus
            placeholder="New folder name"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-amber-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isCreatingFolder}
            className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
          >
            {isCreatingFolder ? 'Creating…' : 'Create'}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowFolderPrompt(false);
              setNewFolderName('');
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Breadcrumbs & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 text-xs font-mono text-slate-400">
          <button
            type="button"
            onClick={() => setFolderStack([])}
            className="hover:text-white transition font-semibold"
          >
            My Drive
          </button>
          {folderStack.map((crumb, idx) => (
            <React.Fragment key={crumb.id}>
              <span className="text-slate-600">/</span>
              <button
                type="button"
                onClick={() => setFolderStack(folderStack.slice(0, idx + 1))}
                className="hover:text-white transition truncate max-w-[160px]"
              >
                {crumb.name}
              </button>
            </React.Fragment>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search Drive files…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:border-indigo-500 focus:outline-none w-48 sm:w-56"
            />
          </div>
          {activeSearch && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setActiveSearch('');
              }}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => void fetchFiles()}
            className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
          </button>
        </form>
      </div>

      {/* Inline Error */}
      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-2">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => void fetchFiles()}
            className="px-2.5 py-1 rounded bg-rose-900/70 hover:bg-rose-800 text-white font-semibold shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Files Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
        {isLoadingFiles ? (
          <div className="p-4 space-y-2.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 rounded-lg bg-slate-900/80 animate-pulse" />
            ))}
          </div>
        ) : files.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <Folder className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-300">
              {activeSearch ? 'No files match your search' : 'No files in this folder yet'}
            </p>
            <p className="text-xs text-slate-500">
              Upload a file, create a folder, or save a portfolio JSON backup to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] font-mono uppercase tracking-wider text-slate-400 bg-slate-900/60">
                  <th className="py-2.5 px-4">Name</th>
                  <th className="py-2.5 px-3 hidden sm:table-cell">Modified</th>
                  <th className="py-2.5 px-3 hidden md:table-cell">Size</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {files.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-900/50 transition text-xs">
                    <td className="py-2.5 px-4">
                      {isFolder(item) ? (
                        <button
                          type="button"
                          onClick={() =>
                            setFolderStack((prev) => [...prev, { id: item.id, name: item.name }])
                          }
                          className="flex items-center gap-2.5 text-left font-medium text-white hover:text-amber-300 transition"
                        >
                          {renderFileIcon(item)}
                          <span className="truncate max-w-[260px]">{item.name}</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2.5 text-slate-200">
                          {renderFileIcon(item)}
                          <span className="truncate max-w-[260px]" title={item.name}>
                            {item.name}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 hidden sm:table-cell whitespace-nowrap">
                      {formatModifiedDate(item.modifiedTime)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 font-mono hidden md:table-cell whitespace-nowrap">
                      {isFolder(item) ? 'Folder' : formatBytes(item.size)}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center justify-end gap-1">
                        {item.webViewLink && (
                          <a
                            href={item.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800"
                            title="Open in Google Drive"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {!isFolder(item) && !isGoogleWorkspaceNative(item.mimeType) && (
                          <button
                            type="button"
                            onClick={() => void handleDownload(item)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-300 hover:bg-slate-800"
                            title="Download"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setRenameTarget(item);
                            setRenameValue(item.name);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                          title="Rename"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingConfirm({ type: 'delete', file: item })}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {nextPageToken && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={isLoadingMore}
            onClick={() => void fetchFiles({ pageToken: nextPageToken, append: true })}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
          >
            {isLoadingMore ? 'Loading…' : 'Load more files'}
          </button>
        </div>
      )}

      {/* Rename Input Modal */}
      {renameTarget && !pendingConfirm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = renameValue.trim();
              if (!trimmed || trimmed === renameTarget.name) {
                setRenameTarget(null);
                return;
              }
              setPendingConfirm({ type: 'rename', file: renameTarget, newName: trimmed });
            }}
            className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-5 space-y-4 shadow-2xl"
          >
            <h5 className="text-sm font-bold text-white font-mono">Rename File</h5>
            <input
              type="text"
              required
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                Continue
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Explicit Confirmation Dialog for Destructive / Mutating Operations */}
      {pendingConfirm && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-xl shrink-0 ${
                  pendingConfirm.type === 'delete'
                    ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                    : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h5 className="text-sm font-bold text-white font-mono">
                  {pendingConfirm.type === 'delete'
                    ? 'Delete from Google Drive?'
                    : 'Rename in Google Drive?'}
                </h5>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {pendingConfirm.type === 'delete'
                    ? `Are you sure you want to permanently delete "${pendingConfirm.file.name}" from your Google Drive? This action cannot be undone.`
                    : `Rename "${pendingConfirm.file.name}" to "${pendingConfirm.newName}" in your Google Drive?`}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isExecutingAction}
                onClick={() => setPendingConfirm(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isExecutingAction}
                onClick={() => void handleConfirmAction()}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                  pendingConfirm.type === 'delete'
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                {isExecutingAction
                  ? 'Working…'
                  : pendingConfirm.type === 'delete'
                    ? 'Delete Permanently'
                    : 'Confirm Rename'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
