import { workspaceFetch } from './googleWorkspaceAuth';

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  snippet: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  labelIds: string[];
  isUnread: boolean;
}

export interface GmailMessageDetail extends GmailMessageSummary {
  bodyText: string;
}

export interface GmailListResult {
  messages: GmailMessageSummary[];
  nextPageToken?: string;
}

interface RawGmailHeader {
  name?: string;
  value?: string;
}

interface RawGmailPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: RawGmailPart[];
}

interface RawGmailMessage {
  id: string;
  threadId: string;
  snippet?: string;
  labelIds?: string[];
  payload?: {
    mimeType?: string;
    headers?: RawGmailHeader[];
    body?: { data?: string };
    parts?: RawGmailPart[];
  };
}

const getHeaderValue = (headers: RawGmailHeader[] | undefined, targetName: string): string => {
  if (!headers) return '';
  const match = headers.find((h) => h.name?.toLowerCase() === targetName.toLowerCase());
  return match?.value || '';
};

const decodeBase64Url = (encoded?: string): string => {
  if (!encoded) return '';
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
};

const encodeBase64Url = (text: string): string => {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const stripHtmlToPlainText = (html: string): string => {
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return (doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
  } catch {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
};

const extractPlainTextBody = (payload?: RawGmailMessage['payload']): string => {
  if (!payload) return '';

  const findPart = (parts: RawGmailPart[] | undefined, targetMime: string): string => {
    if (!parts) return '';
    for (const part of parts) {
      if (part.mimeType === targetMime && part.body?.data) {
        return decodeBase64Url(part.body.data);
      }
      if (part.parts) {
        const nested = findPart(part.parts, targetMime);
        if (nested) return nested;
      }
    }
    return '';
  };

  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  const plainPart = findPart(payload.parts, 'text/plain');
  if (plainPart) return plainPart;

  if (payload.mimeType === 'text/html' && payload.body?.data) {
    return stripHtmlToPlainText(decodeBase64Url(payload.body.data));
  }
  const htmlPart = findPart(payload.parts, 'text/html');
  if (htmlPart) return stripHtmlToPlainText(htmlPart);

  return '';
};

const toSummary = (raw: RawGmailMessage): GmailMessageSummary => {
  const headers = raw.payload?.headers;
  const labelIds = Array.isArray(raw.labelIds) ? raw.labelIds : [];
  return {
    id: raw.id,
    threadId: raw.threadId,
    snippet: raw.snippet || '',
    subject: getHeaderValue(headers, 'Subject') || '(No subject)',
    from: getHeaderValue(headers, 'From') || 'Unknown sender',
    to: getHeaderValue(headers, 'To') || '',
    date: getHeaderValue(headers, 'Date') || '',
    labelIds,
    isUnread: labelIds.includes('UNREAD'),
  };
};

export const listGmailMessages = async (options?: {
  query?: string;
  labelId?: string;
  pageToken?: string;
  maxResults?: number;
}): Promise<GmailListResult> => {
  const params = new URLSearchParams({
    maxResults: String(options?.maxResults ?? 15),
  });
  if (options?.query && options.query.trim()) {
    params.set('q', options.query.trim());
  }
  if (options?.labelId && options.labelId !== 'ALL') {
    params.set('labelIds', options.labelId);
  }
  if (options?.pageToken) {
    params.set('pageToken', options.pageToken);
  }

  const listRes = await workspaceFetch(
    `${GMAIL_API_BASE}/messages?${params.toString()}`,
    { method: 'GET' },
    'Gmail'
  );
  const listData = (await listRes.json()) as {
    messages?: { id: string; threadId: string }[];
    nextPageToken?: string;
  };

  const refs = Array.isArray(listData.messages) ? listData.messages : [];
  if (refs.length === 0) {
    return { messages: [], nextPageToken: listData.nextPageToken };
  }

  const details = await Promise.all(
    refs.map(async (ref) => {
      const metaRes = await workspaceFetch(
        `${GMAIL_API_BASE}/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date`,
        { method: 'GET' },
        'Gmail'
      );
      const raw = (await metaRes.json()) as RawGmailMessage;
      return toSummary(raw);
    })
  );

  return {
    messages: details,
    nextPageToken: listData.nextPageToken,
  };
};

export const getGmailMessageDetail = async (messageId: string): Promise<GmailMessageDetail> => {
  const res = await workspaceFetch(
    `${GMAIL_API_BASE}/messages/${encodeURIComponent(messageId)}?format=full`,
    { method: 'GET' },
    'Gmail'
  );
  const raw = (await res.json()) as RawGmailMessage;
  const summary = toSummary(raw);
  const bodyText = extractPlainTextBody(raw.payload) || summary.snippet || '(Empty message body)';
  return {
    ...summary,
    bodyText,
  };
};

const sanitizeHeaderField = (value: string): string =>
  value.replace(/[\r\n]+/g, ' ').trim();

export const sendGmailMessage = async (payload: {
  to: string;
  subject: string;
  body: string;
}): Promise<{ id: string }> => {
  const safeTo = sanitizeHeaderField(payload.to);
  const safeSubject = sanitizeHeaderField(payload.subject);
  const rfc2822 = [
    `To: ${safeTo}`,
    `Subject: ${safeSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    payload.body,
  ].join('\r\n');

  const res = await workspaceFetch(
    `${GMAIL_API_BASE}/messages/send`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: encodeBase64Url(rfc2822) }),
    },
    'Gmail'
  );
  return (await res.json()) as { id: string };
};

export const trashGmailMessage = async (messageId: string): Promise<void> => {
  await workspaceFetch(
    `${GMAIL_API_BASE}/messages/${encodeURIComponent(messageId)}/trash`,
    { method: 'POST' },
    'Gmail'
  );
};
