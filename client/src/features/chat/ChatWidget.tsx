import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { streamChatMessage } from './chatApi.js';

const QUICK_PROMPTS = [
  'What tech stack does Dwi use?',
  'Ceritakan pengalaman kerja Dwi',
  'How can I book a meeting?',
];

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! Ask me anything about M. Dwi Cahya Winantio — stack, projects, experience, or availability (EN / ID).',
    },
  ]);

  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  async function sendPrompt(rawText: string) {
    const text = rawText.trim();
    if (!text || streaming) return;

    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: 'user', content: text }, { role: 'assistant', content: '' }]);
    setInput('');
    setStreaming(true);

    try {
      await streamChatMessage({
        message: text,
        history,
        onToken: (chunk) => {
          setMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last?.role === 'assistant') {
              copy[copy.length - 1] = { ...last, content: last.content + chunk };
            }
            return copy;
          });
        },
        onError: (errMsg) => {
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { role: 'assistant', content: errMsg };
            return copy;
          });
        },
      });
    } catch {
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = {
          role: 'assistant',
          content: 'Connection interrupted. Please try again or visit /contact.',
        };
        return copy;
      });
    } finally {
      setStreaming(false);
    }
  }

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="DWI.AI portfolio assistant"
          className="fixed bottom-24 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] sm:w-[400px] max-h-[75vh] bg-surface border border-ink rounded overflow-hidden flex flex-col"
        >
          <header className="px-4 py-3 bg-ink text-bg flex items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className="type-mono-sm uppercase">DWI.AI — ASSISTANT</span>
              <span className="type-mono-sm text-[10px] text-gray-500">
                {streaming ? 'TYPING...' : 'ONLINE · EN / ID'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI chat"
              className="w-7 h-7 rounded-full border border-dark-outline flex items-center justify-center type-mono-sm hover:bg-bg hover:text-ink transition-colors"
            >
              ×
            </button>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 min-h-[240px]">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={
                    msg.role === 'user'
                      ? 'max-w-[85%] bg-ink text-bg rounded px-3.5 py-2.5 text-sm'
                      : 'max-w-[85%] bg-bg border border-line text-ink rounded px-3.5 py-2.5 text-sm'
                  }
                >
                  {msg.content || (streaming ? '...' : '')}
                </div>
              </div>
            ))}
          </div>

          <div className="px-4 pb-2 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={streaming}
                onClick={() => sendPrompt(q)}
                className="px-2.5 py-1 rounded-full border border-line bg-bg text-ink hover:bg-ink hover:text-bg type-mono-sm text-[10px] transition-colors disabled:opacity-40"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-3 border-t border-line bg-surface flex items-center gap-2"
          >
            <label htmlFor="widget-chat-input" className="sr-only">
              Ask DWI.AI a question
            </label>
            <input
              ref={inputRef}
              id="widget-chat-input"
              type="text"
              maxLength={500}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Dwi's work..."
              className="flex-1 bg-bg border border-line rounded-full px-3.5 py-2 text-sm text-ink placeholder:text-gray-500 focus:border-ink"
            />
            <button
              type="submit"
              disabled={streaming || !input.trim()}
              className="px-4 py-2 rounded-full bg-ink text-bg border border-ink hover:bg-surface hover:text-ink type-mono-sm uppercase disabled:opacity-40 transition-colors"
            >
              Send
            </button>
          </form>

          <div className="px-4 py-2 border-t border-line bg-bg flex items-center justify-between">
            <span className="type-mono-sm text-[10px] text-gray-500">GROUNDED IN PORTFOLIO DB</span>
            <Link
              to="/contact?tab=booking"
              onClick={() => setOpen(false)}
              className="type-mono-sm text-[10px] uppercase text-ink hover:underline"
            >
              Book a call ↗
            </Link>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close AI chat assistant' : 'Open AI chat assistant'}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-ink text-bg border border-dark-outline flex items-center justify-center hover:bg-surface hover:text-ink hover:border-ink transition-colors duration-150"
      >
        {open ? (
          <span aria-hidden="true" className="type-mono-sm text-lg">
            ×
          </span>
        ) : (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        )}
      </button>
    </>
  );
}
