import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { FALLBACK_MARQUEE_SKILLS } from '../api.js';
import { streamChatMessage } from '../../chat/chatApi.js';
import type { Profile, SkillItem } from '../../../types/domain.ts';

const SUGGESTED_PROMPTS = [
  {
    label: 'Stack & architecture',
    prompt: 'What tech stack does Dwi use for full-stack projects?',
  },
  {
    label: '3D & motion work',
    prompt: 'Tell me about Dwi’s Three.js and GSAP experience.',
  },
  {
    label: 'Availability',
    prompt: 'Is Dwi available for freelance or full-time opportunities?',
  },
];

export function LandingBottom({ profile, skills = [] }: { profile?: Profile; skills?: SkillItem[] }) {
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! Ask me anything about M. Dwi Cahya Winantio — stack, experience, projects, or how to book a 30-minute call.',
    },
  ]);

  const marqueeItems =
    skills.length > 0 ? skills.map((s) => s.name.toUpperCase()) : FALLBACK_MARQUEE_SKILLS;
  const marqueeText = `${marqueeItems.join(' — ')} — `;

  async function handleSend(text: string) {
    const trimmed = text.trim();
    if (!trimmed || streaming) return;

    const history = messages.map((m) => ({ role: m.role, content: m.text }));
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }, { role: 'assistant', text: '' }]);
    setInput('');
    setStreaming(true);

    try {
      await streamChatMessage({
        message: trimmed,
        history,
        onToken: (chunk: string) => {
          setMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last?.role === 'assistant') {
              copy[copy.length - 1] = { ...last, text: last.text + chunk };
            }
            return copy;
          });
        },
        onError: (errMsg: string) => {
          setMessages((prev) => {
            const copy = [...prev];
            copy[copy.length - 1] = { role: 'assistant', text: errMsg };
            return copy;
          });
        },
      });
    } catch {
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = {
          role: 'assistant',
          text: 'Assistant is temporarily unavailable. Please visit /contact.',
        };
        return copy;
      });
    } finally {
      setStreaming(false);
    }
  }

  return (
    <>
      {/* 1) Infinite Tech Stack Marquee */}
      <section
        aria-label="Technology Stack"
        className="bg-bg border-b border-line py-gutter-lg overflow-hidden"
      >
        <style>{`
          @keyframes pdwiMarquee {
            0% { transform: translateX(0); }
            100% { transform: translateX(-50%); }
          }
          .pdwi-marquee-track {
            display: flex;
            width: max-content;
            animation: pdwiMarquee 28s linear infinite;
          }
          @media (prefers-reduced-motion: reduce) {
            .pdwi-marquee-track { animation: none; }
          }
        `}</style>
        <div className="pdwi-marquee-track">
          <span className="type-display-lg uppercase whitespace-nowrap text-stroke-dark pr-8">
            {marqueeText}
          </span>
          <span
            aria-hidden="true"
            className="type-display-lg uppercase whitespace-nowrap text-stroke-dark pr-8"
          >
            {marqueeText}
          </span>
        </div>
      </section>

      {/* 2) Two-Column "Ask my AI." Teaser */}
      <section
        id="ask-ai"
        aria-label="AI Assistant"
        className="bg-bg px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section border-b border-line"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <div className="lg:col-span-6 flex flex-col gap-gutter-md">
            <span className="type-mono-sm uppercase text-gray-700">04 / AI ASSISTANT</span>
            <h2 className="type-display-ai text-ink text-balance">Ask my AI.</h2>
            <p className="text-lg text-gray-700 max-w-prose">
              A portfolio assistant grounded in real project data. Ask about stack, experience, or
              availability in English or Bahasa Indonesia.
            </p>
          </div>

          <div className="lg:col-span-6 flex flex-col gap-gutter-sm">
            <div className="bg-surface border border-line rounded p-gutter-md flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between pb-gutter-sm border-b border-line">
                <span className="type-mono-sm uppercase text-ink">DWI.AI — WORK &amp; STACK</span>
                <span className="type-mono-sm uppercase text-gray-700">ONLINE</span>
              </div>

              <div className="flex flex-col gap-3 max-h-72 overflow-y-auto">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={
                        msg.role === 'user'
                          ? 'max-w-md bg-ink text-bg rounded px-4 py-3 text-sm'
                          : 'max-w-md bg-bg border border-line rounded px-4 py-3 text-sm text-ink flex flex-col items-start gap-2'
                      }
                    >
                      <p>{msg.text}</p>
                      {msg.role === 'assistant' && i === 0 && (
                        <Link
                          to="/works"
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface text-ink border border-ink hover:bg-ink hover:text-bg transition-colors type-mono-sm uppercase"
                        >
                          <span>View works</span>
                          <span aria-hidden="true">↗</span>
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend(input);
                }}
                className="flex items-center gap-2 pt-gutter-sm border-t border-line"
              >
                <label htmlFor="landing-ai-input" className="sr-only">
                  Ask a question about M. Dwi Cahya Winantio
                </label>
                <input
                  id="landing-ai-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about stack, experience, or availability..."
                  className="flex-1 bg-bg border border-line rounded-full px-4 py-2.5 text-sm text-ink placeholder:text-gray-500 focus:border-ink"
                />
                <Button type="submit" size="md">
                  Send
                </Button>
              </form>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {SUGGESTED_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setInput(item.prompt)}
                  className="inline-flex items-center px-4 py-1.5 rounded-full bg-surface text-ink border border-line hover:bg-ink hover:text-bg hover:border-ink transition-colors duration-150 type-mono-sm uppercase"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3) Big CTA Section */}
      <section
        aria-label="Next Project Call to Action"
        className="bg-bg px-page-margin-mobile lg:px-page-margin py-gutter-xl lg:py-section"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-end">
          <div className="lg:col-span-8 flex flex-col gap-gutter-sm">
            <span className="type-mono-sm uppercase text-gray-700">05 / NEXT PROJECT</span>
            <h2 className="type-display-lg text-ink text-balance">
              Let&apos;s build something sharp.
            </h2>
          </div>

          <div className="lg:col-span-4 flex flex-col lg:items-end gap-gutter-sm">
            <Button to="/contact?tab=booking" size="lg">
              <span>Book a call</span>
              <span
                aria-hidden="true"
                className="type-mono-sm transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              >
                ↗
              </span>
            </Button>

            <a
              href={`mailto:${profile?.email || 'hello@dwiscript.my.id'}`}
              className="type-mono-sm uppercase text-ink hover:bg-ink hover:text-bg px-2 py-1 rounded-sm transition-colors duration-150"
            >
              {profile?.email || 'hello@dwiscript.my.id'} ↗
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
