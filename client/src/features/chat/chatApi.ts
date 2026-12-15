const API_BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api';
const SESSION_KEY = 'pdwi_chat_session_id';

export function getChatSessionId() {
  try {
    let id = window.sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return `sess-${Date.now()}`;
  }
}

export interface ChatKnowledgeSource {
  id: string;
  title: string;
  category: string;
}

export interface ChatMetaPayload {
  sessionId: string;
  usedKnowledge: boolean;
  sources: ChatKnowledgeSource[];
}

export interface StreamChatOptions {
  message: string;
  history?: Array<{ role: string; content: string }>;
  lang?: 'en' | 'id';
  onMeta?: (data: ChatMetaPayload) => void;
  onToken?: (text: string) => void;
  onDone?: (data: any) => void;
  onError?: (msg: string) => void;
  signal?: AbortSignal;
}

export async function streamChatMessage({
  message,
  history = [],
  lang = 'en',
  onMeta,
  onToken,
  onDone,
  onError,
  signal,
}: StreamChatOptions) {
  const response = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      sessionId: getChatSessionId(),
      message,
      history: history.slice(-6),
      lang,
    }),
    signal,
  });

  if (!response.ok || !response.body) {
    const fallback = await response.json().catch(() => null);
    const msg = fallback?.error?.message || 'Unable to reach AI assistant right now.';
    onError?.(msg);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';

    for (const block of parts) {
      const lines = block.split('\n');
      let dataStr = '';
      let currentEvent = 'message';

      for (const line of lines) {
        if (line.startsWith('event:')) {
          currentEvent = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataStr += line.slice(5).trim();
        }
      }

      if (!dataStr) continue;
      try {
        const parsed = JSON.parse(dataStr);
        if (currentEvent === 'meta') onMeta?.(parsed);
        else if (currentEvent === 'token') onToken?.(parsed.text || '');
        else if (currentEvent === 'done') onDone?.(parsed);
        else if (currentEvent === 'error') onError?.(parsed.message || 'Chat error');
      } catch {
        // ignore malformed chunk
      }
    }
  }
}
