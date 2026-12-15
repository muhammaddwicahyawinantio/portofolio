import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpRight, BookOpen, Smile, Square, X } from 'lucide-react';
import { cn } from '../../lib/utils.js';
import { normalizeLang } from '../../lib/i18n.js';
import { streamChatMessage, type ChatKnowledgeSource } from './chatApi.js';
import { extractChatActionLinks } from './chatLinks.js';

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  stopped?: boolean;
  usedKnowledge?: boolean;
  sources?: ChatKnowledgeSource[];
}

const EMOJIS = ['👍', '🙏', '🔥', '✨', '👀', '🚀', '💡', '💻'];
const MAX_LENGTH = 500;

let idCounter = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${idCounter++}`;

const popoverMotion = {
  initial: { opacity: 0, y: 6, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 6, scale: 0.97 },
  transition: { duration: 0.15 },
};

export function ChatWidget() {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [caret, setCaret] = useState(0);
  const [streaming, setStreaming] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hi! Ask me anything about M. Dwi Cahya Winantio — stack, projects, experience, or availability (EN / ID).',
    },
  ]);

  const listRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const emojiWrapRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stickToBottomRef = useRef(true);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [showAskHint, setShowAskHint] = useState(false);
  const uid = useId();

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    stickToBottomRef.current = true;
    setShowScrollDown(false);
  };

  useEffect(() => {
    if (open) return undefined;

    let hideTimer: number | undefined;
    let showTimer: number | undefined;

    const triggerPulse = () => {
      if (document.hidden) {
        showTimer = window.setTimeout(triggerPulse, 5000);
        return;
      }
      setShowAskHint(true);
      hideTimer = window.setTimeout(() => {
        setShowAskHint(false);
        showTimer = window.setTimeout(triggerPulse, 5000);
      }, 3000);
    };

    showTimer = window.setTimeout(triggerPulse, 2500);

    return () => {
      if (showTimer !== undefined) window.clearTimeout(showTimer);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    textareaRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (emojiOpen) {
          setEmojiOpen(false);
        } else {
          setOpen(false);
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, emojiOpen]);

  useEffect(() => {
    if (!emojiOpen) return undefined;
    const onMouseDown = (e: MouseEvent) => {
      if (!emojiWrapRef.current?.contains(e.target as Node)) {
        setEmojiOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [emojiOpen]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  useEffect(() => {
    const el = listRef.current;
    if (!el || !open || !stickToBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, streaming, open]);

  const insertEmoji = (em: string) => {
    const next = (input.slice(0, caret) + em + input.slice(caret)).slice(0, MAX_LENGTH);
    const pos = Math.min(caret + em.length, next.length);
    setInput(next);
    setCaret(pos);
    setEmojiOpen(false);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  async function sendPrompt(rawText: string) {
    const text = rawText.trim();
    if (!text || streaming) return;

    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    stickToBottomRef.current = true;
    setMessages((prev) => [
      ...prev,
      { id: nextId('u'), role: 'user', content: text },
      { id: nextId('a'), role: 'assistant', content: '' },
    ]);
    setInput('');
    setCaret(0);
    setEmojiOpen(false);
    setStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamChatMessage({
        message: text,
        history,
        lang: normalizeLang(i18n.language),
        signal: controller.signal,
        onMeta: (meta) => {
          setMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last?.role === 'assistant') {
              copy[copy.length - 1] = {
                ...last,
                usedKnowledge: Boolean(meta.usedKnowledge),
                sources: Array.isArray(meta.sources) ? meta.sources.slice(0, 3) : [],
              };
            }
            return copy;
          });
        },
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
            const last = copy[copy.length - 1];
            if (last?.role === 'assistant') {
              copy[copy.length - 1] = { ...last, content: errMsg };
            }
            return copy;
          });
        },
      });
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setMessages((prev) => {
          const copy = [...prev];
          const last = copy[copy.length - 1];
          if (last?.role === 'assistant') {
            copy[copy.length - 1] = {
              ...last,
              content: last.content ? last.content : t('chatbot.stoppedNote'),
              stopped: true,
            };
          }
          return copy;
        });
      } else {
        setMessages((prev) => {
          const copy = [...prev];
          const last = copy[copy.length - 1];
          if (last?.role === 'assistant') {
            copy[copy.length - 1] = {
              ...last,
              content: t('chatbot.errorFallback'),
            };
          }
          return copy;
        });
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setStreaming(false);
    }
  }

  function stopStreaming() {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    textareaRef.current?.focus();
  }

  const canSend = input.trim().length > 0 && !streaming;
  const nearLimit = input.length > MAX_LENGTH * 0.9;
  const lastMsg = messages[messages.length - 1];
  const isWaitingFirstToken =
    streaming && lastMsg?.role === 'assistant' && lastMsg.content.length === 0;

  return (
    <MotionConfig reducedMotion="user">
      {open && (
        <motion.section
          key="chat-dialog"
          role="dialog"
          aria-modal="false"
          aria-label="DWI.AI"
          data-lenis-prevent=""
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-20 inset-x-3 sm:inset-x-auto sm:bottom-28 sm:right-6 z-50 w-auto sm:w-[390px] h-[min(76dvh,560px)] rounded-3xl border border-line bg-surface p-3.5 sm:p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-12px_rgba(0,0,0,0.12)] flex flex-col"
        >
            {/* Header */}
            <header className="flex items-center justify-between px-1 pb-2 border-b border-line">
              <div className="flex items-center gap-2.5">
                <img
                  src="/dwibot.webp"
                  alt=""
                  aria-hidden="true"
                  className="h-10 w-10 object-contain shrink-0 mix-blend-multiply"
                />
                <div className="flex flex-col leading-tight">
                  <span className="text-sm font-semibold tracking-tight text-ink">{t('chatbot.title')}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t('chatbot.closeLabel')}
                  className="grid h-7 w-7 place-items-center rounded-lg text-gray-500 transition-colors hover:bg-bg hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Thread */}
            <div className="relative mt-3 flex-1 min-h-0 flex flex-col">
              <div
                ref={listRef}
                role="log"
                aria-live="polite"
                aria-label="Conversation"
                data-lenis-prevent=""
                onScroll={(e) => {
                  const el = e.currentTarget;
                  const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
                  const atBottom = distanceFromBottom < 48;
                  stickToBottomRef.current = atBottom;
                  setShowScrollDown(distanceFromBottom > 64);
                }}
                className="flex-1 min-h-0 space-y-2.5 overflow-y-auto overscroll-contain pl-1 pr-2 pb-2 touch-pan-y [-webkit-overflow-scrolling:touch] [scrollbar-width:thin]"
              >
              <AnimatePresence initial={false}>
                {messages.map((msg) => {
                  if (msg.role === 'assistant' && msg.content === '' && streaming) {
                    return null;
                  }
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className={cn(
                        'flex flex-col',
                        msg.role === 'user' ? 'items-end' : 'items-start'
                      )}
                    >
                      <p
                        className={cn(
                          'max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed',
                          msg.role === 'user'
                            ? 'rounded-br-md bg-ink text-bg'
                            : msg.stopped
                              ? 'rounded-bl-md border border-dashed border-line text-gray-500'
                              : 'rounded-bl-md bg-bg border border-line text-ink'
                        )}
                      >
                        {msg.id === 'welcome' ? t('chatbot.welcome') : msg.content}
                      </p>
                      {msg.role === 'assistant' &&
                        msg.id !== 'welcome' &&
                        msg.content.length > 0 &&
                        !msg.stopped && (() => {
                          const actionLinks = extractChatActionLinks(msg.content);
                          if (actionLinks.length === 0) return null;
                          return (
                            <div
                              data-testid="chat-action-links"
                              className="mt-1.5 flex max-w-[85%] flex-wrap items-center gap-1.5"
                            >
                              {actionLinks.map((item) =>
                                item.external ? (
                                  <a
                                    key={item.key}
                                    href={item.href}
                                    target={item.isMail ? undefined : '_blank'}
                                    rel={item.isMail ? undefined : 'noreferrer noopener'}
                                    className="inline-flex items-center gap-1 rounded-full border border-ink bg-ink text-bg px-2.5 py-1 type-mono-sm text-[10px] uppercase hover:bg-surface hover:text-ink transition-colors"
                                  >
                                    <span>{item.label}</span>
                                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                ) : (
                                  <Link
                                    key={item.key}
                                    to={item.href}
                                    onClick={() => setOpen(false)}
                                    className="inline-flex items-center gap-1 rounded-full border border-ink bg-ink text-bg px-2.5 py-1 type-mono-sm text-[10px] uppercase hover:bg-surface hover:text-ink transition-colors"
                                  >
                                    <span>{item.label}</span>
                                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                  </Link>
                                )
                              )}
                            </div>
                          );
                        })()}
                      {msg.role === 'assistant' &&
                        msg.id !== 'welcome' &&
                        msg.content.length > 0 &&
                        !msg.stopped &&
                        msg.usedKnowledge &&
                        msg.sources &&
                        msg.sources.length > 0 && (
                          <div
                            data-testid="knowledge-badge"
                            className="mt-1 flex max-w-[85%] flex-wrap items-center gap-1"
                          >
                            <span
                              title={msg.sources.map((s) => s.title).join(', ')}
                              className="inline-flex max-w-full items-center gap-1 rounded-full border border-line bg-bg px-2 py-0.5 type-mono-sm text-[10px] text-ink"
                            >
                              <BookOpen className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                              <span className="truncate max-w-[220px]">
                                {msg.sources
                                  .slice(0, 3)
                                  .map((s) => s.title)
                                  .join(' · ')}
                              </span>
                            </span>
                          </div>
                        )}
                    </motion.div>
                  );
                })}

                {isWaitingFirstToken && (
                  <motion.div
                    key="typing"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.1 } }}
                    className="flex items-start"
                  >
                    <span
                      className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-bg border border-line px-3.5 py-2.5"
                      aria-label={t('chatbot.typing')}
                    >
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          className="h-1.5 w-1.5 rounded-full bg-gray-500"
                          animate={{ y: [0, -3, 0], opacity: [0.45, 1, 0.45] }}
                          transition={{
                            duration: 0.9,
                            repeat: Infinity,
                            delay: i * 0.15,
                            ease: 'easeInOut',
                          }}
                        />
                      ))}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
              </div>

              <AnimatePresence>
                {showScrollDown && (
                  <motion.button
                    type="button"
                    onClick={() => scrollToBottom('smooth')}
                    aria-label={t('chatbot.scrollLatestAria')}
                    initial={{ opacity: 0, y: 6, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.92 }}
                    transition={{ duration: 0.15 }}
                    className="absolute bottom-2 right-2 z-10 inline-flex items-center gap-1 rounded-full border border-line bg-surface/95 px-2.5 py-1 type-mono-sm text-[10px] uppercase text-ink shadow-[0_4px_12px_rgba(10,10,10,0.1)] hover:border-ink"
                  >
                    <span>{t('chatbot.latest')}</span>
                    <ArrowDown className="h-3 w-3" aria-hidden="true" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {/* Composer */}
            <div
              className={cn(
                'relative mt-2.5 rounded-2xl border border-line bg-bg/80 transition-colors',
                'focus-within:border-ink/40 focus-within:bg-surface focus-within:ring-4 focus-within:ring-ink/[0.04]'
              )}
            >
              <label htmlFor={`${uid}-input`} className="sr-only">
                {t('chatbot.inputLabel')}
              </label>
              <textarea
                ref={textareaRef}
                id={`${uid}-input`}
                rows={1}
                value={input}
                maxLength={MAX_LENGTH}
                placeholder={t('chatbot.placeholder')}
                onChange={(e) => {
                  setInput(e.target.value);
                  setCaret(e.target.selectionStart ?? e.target.value.length);
                }}
                onSelect={(e) => setCaret(e.currentTarget.selectionStart ?? input.length)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void sendPrompt(input);
                  }
                }}
                className="block max-h-[120px] min-h-[44px] w-full resize-none bg-transparent px-3.5 pb-1 pt-3 text-base sm:text-sm leading-relaxed text-ink outline-none placeholder:text-gray-500"
              />

              <div className="flex items-center gap-0.5 px-1.5 pb-1.5">
                <div ref={emojiWrapRef} className="relative">
                  <button
                    type="button"
                    aria-label={t('chatbot.emoji')}
                    aria-expanded={emojiOpen}
                    onClick={() => setEmojiOpen((o) => !o)}
                    className={cn(
                      'grid h-8 w-8 place-items-center rounded-lg text-gray-500 transition-colors hover:bg-bg hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40',
                      emojiOpen && 'bg-bg text-ink'
                    )}
                  >
                    <Smile className="h-4 w-4" />
                  </button>
                  <AnimatePresence>
                    {emojiOpen && (
                      <motion.div
                        {...popoverMotion}
                        className="absolute bottom-full left-0 z-30 mb-2 grid w-[168px] grid-cols-4 gap-0.5 rounded-xl border border-line bg-surface p-1 shadow-lg"
                      >
                        {EMOJIS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            aria-label={`Insert ${em}`}
                            onClick={() => insertEmoji(em)}
                            className="grid h-9 w-9 place-items-center rounded-lg text-lg transition-transform hover:scale-110 hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40"
                          >
                            {em}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <span
                  className={cn(
                    'ml-auto mr-2 text-[11px] tabular-nums transition-colors',
                    nearLimit ? 'text-ink font-medium' : 'text-gray-500'
                  )}
                  aria-label={`${input.length} of ${MAX_LENGTH} characters`}
                >
                  {input.length}/{MAX_LENGTH}
                </span>

                <motion.button
                  type="button"
                  onClick={streaming ? stopStreaming : () => void sendPrompt(input)}
                  disabled={!streaming && !canSend}
                  aria-label={streaming ? t('chatbot.stop') : t('chatbot.send')}
                  whileTap={{ scale: 0.92 }}
                  animate={{ borderRadius: streaming ? 10 : 999 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className={cn(
                    'relative grid h-8 w-8 place-items-center overflow-hidden transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
                    streaming
                      ? 'bg-ink text-bg'
                      : canSend
                        ? 'bg-ink text-bg hover:bg-ink-soft'
                        : 'cursor-not-allowed bg-line text-gray-500'
                  )}
                >
                  {streaming && (
                    <motion.span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[inherit] border-2 border-transparent border-t-bg/70"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                    />
                  )}
                  <AnimatePresence mode="popLayout" initial={false}>
                    {streaming ? (
                      <motion.span
                        key="stop"
                        initial={{ scale: 0, rotate: -90 }}
                        animate={{ scale: 1, rotate: 0 }}
                        exit={{ scale: 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                      >
                        <Square className="h-3 w-3 fill-current" />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="send"
                        initial={{ scale: 0, y: 6 }}
                        animate={{ scale: 1, y: 0 }}
                        exit={{ scale: 0, y: -6 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                      >
                        <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[11px] text-gray-500">
              <span className="truncate">{t('chatbot.privacyNote')}</span>
              <Link
                to="/contact?tab=booking"
                onClick={() => setOpen(false)}
                className="shrink-0 inline-flex items-center gap-0.5 type-mono-sm text-[10px] uppercase text-ink hover:underline"
              >
                <span>{t('chatbot.bookCall')}</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </motion.section>
      )}

      <motion.button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? t('chatbot.closeAria') : t('chatbot.openAria')}
        animate={open ? { y: 0, rotate: 0 } : { y: [0, -8, 0], rotate: [0, -1.5, 1.5, 0] }}
        transition={
          open
            ? { duration: 0.2 }
            : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
        }
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        className={cn(
          'fixed bottom-4 right-3 sm:bottom-6 sm:right-6 z-40 flex items-center justify-center transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50 focus-visible:ring-offset-2',
          open
            ? 'w-14 h-14 rounded-full bg-ink text-bg border border-dark-outline hover:bg-surface hover:text-ink hover:border-ink'
            : 'w-24 h-24 sm:w-32 sm:h-32 bg-transparent border-0 shadow-none p-0'
        )}
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <>
            <AnimatePresence>
              {showAskHint && (
                <motion.span
                  key="ask-me-hint"
                  aria-hidden="true"
                  initial={{ opacity: 0, y: 6, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.94 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute bottom-full right-1 mb-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium tracking-tight text-ink whitespace-nowrap shadow-[0_4px_12px_rgba(10,10,10,0.08)]"
                >
                  {t('chatbot.askHint')}
                </motion.span>
              )}
            </AnimatePresence>
            <img
              src="/dwibot.webp"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain mix-blend-multiply drop-shadow-[0_6px_14px_rgba(10,10,10,0.18)]"
            />
          </>
        )}
      </motion.button>
    </MotionConfig>
  );
}
