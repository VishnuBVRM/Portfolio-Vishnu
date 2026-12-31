import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Inbox,
  Loader2,
  LogOut,
  Mail,
  PenSquare,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  WorkspaceAuthError,
  clearWorkspaceSession,
  connectGoogleWorkspace,
  getWorkspaceAccessToken,
  getWorkspaceAccountEmail,
} from '../services/googleWorkspaceAuth';
import {
  GmailMessageDetail,
  GmailMessageSummary,
  getGmailMessageDetail,
  listGmailMessages,
  sendGmailMessage,
  trashGmailMessage,
} from '../services/gmail';
import { usePortfolio } from '../context/PortfolioContext';

const formatEmailDate = (raw: string): string => {
  if (!raw) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

type LabelFilter = 'INBOX' | 'SENT' | 'ALL';

interface PendingGmailAction {
  type: 'send' | 'trash';
  message?: GmailMessageSummary;
  draft?: { to: string; subject: string; body: string };
}

export const GmailTab: React.FC = () => {
  const { showToast } = usePortfolio();

  const [isConnected, setIsConnected] = useState<boolean>(() => Boolean(getWorkspaceAccessToken()));
  const [accountEmail, setAccountEmail] = useState<string>(() => getWorkspaceAccountEmail() || '');
  const [isConnecting, setIsConnecting] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [labelFilter, setLabelFilter] = useState<LabelFilter>('INBOX');
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');

  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedDetail, setSelectedDetail] = useState<GmailMessageDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  const [isComposing, setIsComposing] = useState(false);
  const [draftTo, setDraftTo] = useState('');
  const [draftSubject, setDraftSubject] = useState('');
  const [draftBody, setDraftBody] = useState('');

  const [pendingConfirm, setPendingConfirm] = useState<PendingGmailAction | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  const handleAuthExpired = useCallback((message: string) => {
    setIsConnected(false);
    setAccountEmail('');
    setMessages([]);
    setSelectedDetail(null);
    setAuthNotice(message);
  }, []);

  const fetchMessages = useCallback(
    async (opts?: { pageToken?: string; append?: boolean }) => {
      const append = Boolean(opts?.append);
      if (append) setIsLoadingMore(true);
      else setIsLoadingList(true);
      setErrorMessage(null);
      try {
        const res = await listGmailMessages({
          query: activeQuery,
          labelId: labelFilter,
          pageToken: opts?.pageToken,
          maxResults: 15,
        });
        setMessages((prev) => (append ? [...prev, ...res.messages] : res.messages));
        setNextPageToken(res.nextPageToken);
      } catch (err) {
        if (err instanceof WorkspaceAuthError) {
          handleAuthExpired(err.message);
        } else {
          setErrorMessage(err instanceof Error ? err.message : 'Unable to load Gmail messages.');
        }
      } finally {
        setIsLoadingList(false);
        setIsLoadingMore(false);
      }
    },
    [activeQuery, labelFilter, handleAuthExpired]
  );

  useEffect(() => {
    if (isConnected) {
      void fetchMessages();
    }
  }, [isConnected, fetchMessages]);

  const handleConnect = async () => {
    setIsConnecting(true);
    setAuthNotice(null);
    setErrorMessage(null);
    try {
      const res = await connectGoogleWorkspace();
      setAccountEmail(res.email);
      setIsConnected(true);
      showToast('Gmail connected!', 'success');
    } catch (err) {
      console.error('Gmail connection failed:', err);
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthNotice('Sign-in was cancelled. Click the button again to connect Gmail.');
      } else if (code === 'auth/popup-blocked') {
        setAuthNotice('Pop-up was blocked by your browser. Please allow pop-ups and try again.');
      } else {
        setAuthNotice(
          err instanceof Error ? err.message : 'Could not connect Gmail. Please try again.'
        );
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = () => {
    clearWorkspaceSession();
    setIsConnected(false);
    setAccountEmail('');
    setMessages([]);
    setSelectedDetail(null);
    setIsComposing(false);
    setActiveQuery('');
    setSearchInput('');
    showToast('Disconnected Gmail session.', 'info');
  };

  const handleOpenMessage = async (msg: GmailMessageSummary) => {
    setIsComposing(false);
    setIsLoadingDetail(true);
    setErrorMessage(null);
    try {
      const detail = await getGmailMessageDetail(msg.id);
      setSelectedDetail(detail);
    } catch (err) {
      if (err instanceof WorkspaceAuthError) {
        handleAuthExpired(err.message);
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Could not open message.');
      }
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleComposeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTo.trim() || !draftSubject.trim()) return;
    setPendingConfirm({
      type: 'send',
      draft: {
        to: draftTo.trim(),
        subject: draftSubject.trim(),
        body: draftBody,
      },
    });
  };

  const handleConfirmAction = async () => {
    if (!pendingConfirm) return;
    setIsExecuting(true);
    setErrorMessage(null);
    try {
      if (pendingConfirm.type === 'send' && pendingConfirm.draft) {
        await sendGmailMessage(pendingConfirm.draft);
        showToast(`Email sent to ${pendingConfirm.draft.to}.`, 'success');
        setDraftTo('');
        setDraftSubject('');
        setDraftBody('');
        setIsComposing(false);
        await fetchMessages();
      } else if (pendingConfirm.type === 'trash' && pendingConfirm.message) {
        await trashGmailMessage(pendingConfirm.message.id);
        showToast('Message moved to Gmail Trash.', 'info');
        if (selectedDetail?.id === pendingConfirm.message.id) {
          setSelectedDetail(null);
        }
        await fetchMessages();
      }
      setPendingConfirm(null);
    } catch (err) {
      if (err instanceof WorkspaceAuthError) {
        handleAuthExpired(err.message);
      } else {
        setErrorMessage(err instanceof Error ? err.message : 'Gmail action failed.');
      }
      setPendingConfirm(null);
    } finally {
      setIsExecuting(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4">
        <div className="max-w-md w-full rounded-2xl bg-slate-950 border border-slate-800 p-8 text-center space-y-5 shadow-xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center">
            <Mail className="w-7 h-7 text-rose-400" />
          </div>
          <div className="space-y-2">
            <h4 className="text-lg font-bold text-white font-mono">Connect Gmail</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Sign in with Google to view your inbox, search recruiter messages, send replies, and organize mail directly from your portfolio admin dashboard.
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
            <Mail className="w-4 h-4 text-rose-400" />
            <span>Gmail Workspace</span>
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            {accountEmail ? `Connected as ${accountEmail}` : 'Gmail connected'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedDetail(null);
              setIsComposing(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>Compose</span>
          </button>

          <button
            type="button"
            onClick={handleDisconnect}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 text-xs font-semibold transition border border-slate-800"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Disconnect</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      {!isComposing && !selectedDetail && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
            {(['INBOX', 'SENT', 'ALL'] as LabelFilter[]).map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => setLabelFilter(label)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  labelFilter === label
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label === 'INBOX' ? 'Inbox' : label === 'SENT' ? 'Sent' : 'All Mail'}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveQuery(searchInput.trim());
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search Gmail…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-xs focus:border-indigo-500 focus:outline-none w-48 sm:w-56"
              />
            </div>
            {activeQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveQuery('');
                }}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => void fetchMessages()}
              className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingList ? 'animate-spin' : ''}`} />
            </button>
          </form>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-2">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => void fetchMessages()}
            className="px-2.5 py-1 rounded bg-rose-900/70 hover:bg-rose-800 text-white font-semibold shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Compose View */}
      {isComposing ? (
        <form
          onSubmit={handleComposeSubmit}
          className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h5 className="text-sm font-bold text-white font-mono">New Email</h5>
            <button
              type="button"
              onClick={() => setIsComposing(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">To</label>
            <input
              type="email"
              required
              placeholder="recipient@example.com"
              value={draftTo}
              onChange={(e) => setDraftTo(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Subject</label>
            <input
              type="text"
              required
              placeholder="Email subject"
              value={draftSubject}
              onChange={(e) => setDraftSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Message</label>
            <textarea
              rows={8}
              required
              placeholder="Write your message…"
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-white text-xs focus:border-indigo-500 focus:outline-none resize-y"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsComposing(false)}
              className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Review &amp; Send</span>
            </button>
          </div>
        </form>
      ) : isLoadingDetail ? (
        <div className="p-8 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading message…</span>
        </div>
      ) : selectedDetail ? (
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <button
              type="button"
              onClick={() => setSelectedDetail(null)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to list</span>
            </button>
            <button
              type="button"
              onClick={() => setPendingConfirm({ type: 'trash', message: selectedDetail })}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-500/30 text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Move to Trash</span>
            </button>
          </div>

          <div className="space-y-1">
            <h5 className="text-base font-bold text-white">{selectedDetail.subject}</h5>
            <div className="text-xs text-slate-400">
              <span className="font-semibold text-slate-300">From:</span> {selectedDetail.from}
            </div>
            {selectedDetail.to && (
              <div className="text-xs text-slate-400">
                <span className="font-semibold text-slate-300">To:</span> {selectedDetail.to}
              </div>
            )}
            <div className="text-[11px] text-slate-500 font-mono">
              {formatEmailDate(selectedDetail.date)}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-slate-200 whitespace-pre-wrap break-words leading-relaxed max-h-[380px] overflow-y-auto">
            {selectedDetail.bodyText}
          </div>
        </div>
      ) : (
        /* Messages List */
        <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
          {isLoadingList ? (
            <div className="p-4 space-y-2.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-14 rounded-lg bg-slate-900/80 animate-pulse" />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <Inbox className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-300">
                {activeQuery ? 'No emails match your search' : 'No messages found'}
              </p>
              <p className="text-xs text-slate-500">
                Try changing the label filter or clearing your search query.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className="p-3.5 hover:bg-slate-900/60 transition flex items-start justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => void handleOpenMessage(msg)}
                    className="flex-1 min-w-0 text-left space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs truncate ${
                          msg.isUnread ? 'font-bold text-white' : 'font-medium text-slate-300'
                        }`}
                      >
                        {msg.from}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono shrink-0">
                        {formatEmailDate(msg.date)}
                      </span>
                    </div>
                    <div
                      className={`text-xs truncate ${
                        msg.isUnread ? 'font-semibold text-indigo-300' : 'text-slate-200'
                      }`}
                    >
                      {msg.subject}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">{msg.snippet}</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPendingConfirm({ type: 'trash', message: msg })}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 shrink-0"
                    title="Move to Trash"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!isComposing && !selectedDetail && nextPageToken && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={isLoadingMore}
            onClick={() => void fetchMessages({ pageToken: nextPageToken, append: true })}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700"
          >
            {isLoadingMore ? 'Loading…' : 'Load more messages'}
          </button>
        </div>
      )}

      {/* Explicit Confirmation Dialog for Sending or Trashing Emails */}
      {pendingConfirm && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-xl shrink-0 ${
                  pendingConfirm.type === 'trash'
                    ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                    : 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h5 className="text-sm font-bold text-white font-mono">
                  {pendingConfirm.type === 'send'
                    ? 'Send Email via Gmail?'
                    : 'Move Email to Trash?'}
                </h5>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {pendingConfirm.type === 'send' && pendingConfirm.draft
                    ? `Send "${pendingConfirm.draft.subject}" to ${pendingConfirm.draft.to} from your connected Gmail account?`
                    : `Move "${pendingConfirm.message?.subject || 'this message'}" to your Gmail Trash?`}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isExecuting}
                onClick={() => setPendingConfirm(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isExecuting}
                onClick={() => void handleConfirmAction()}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                  pendingConfirm.type === 'trash'
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                {isExecuting
                  ? 'Working…'
                  : pendingConfirm.type === 'send'
                    ? 'Send Email'
                    : 'Move to Trash'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
