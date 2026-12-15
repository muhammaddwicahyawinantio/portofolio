import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../api.js';
import { AdminAnalyticsSection } from '../components/AdminAnalyticsSection.jsx';

function pad(n: number | undefined) {
  return String(n ?? 0).padStart(2, '0');
}

export function AdminOverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: async () => (await adminApi.overview()).data,
  });

  const stats = [
    { label: 'TOTAL PROJECTS', value: data?.totalProjects ?? 0, to: '/admin/projects', suffix: '' },
    { label: 'PENDING BOOKINGS', value: data?.pendingBookings ?? 0, to: '/admin/bookings', suffix: '' },
    { label: 'CHATS TODAY', value: data?.chatsToday ?? 0, to: '/admin/chatbot', suffix: '' },
    { label: 'CHAT SESSIONS', value: data?.totalChatSessions ?? 0, to: '/admin/chatbot', suffix: '' },
    { label: 'KB ANSWERS', value: data?.knowledgeUsagePct ?? 0, to: '/admin/chatbot', suffix: '%' },
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      <header className="flex items-center justify-between border-b border-line pb-4">
        <span className="type-mono-sm uppercase text-gray-700">00 / DASHBOARD</span>
        <Link
          to="/"
          target="_blank"
          rel="noreferrer"
          className="px-4 py-2 rounded-full border border-line bg-surface type-mono-sm uppercase text-ink hover:bg-ink hover:text-bg transition-colors"
        >
          View live site ↗
        </Link>
      </header>

      <section aria-label="Overview statistics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className="bg-surface border border-line rounded p-4 flex flex-col gap-1 hover:border-ink transition-colors"
          >
            <span className="type-mono-sm uppercase text-gray-700">{s.label}</span>
            <span className="font-display text-4xl font-semibold text-ink tabular-nums">
              {isLoading ? '--' : `${pad(s.value)}${s.suffix}`}
            </span>
          </Link>
        ))}
      </section>

      <AdminAnalyticsSection />

      <section className="bg-surface border border-line rounded p-gutter-md flex flex-col gap-3">
        <span className="type-mono-sm uppercase text-gray-700">QUICK ACCESS</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { to: '/admin/projects', label: 'Manage Projects', desc: 'Add, reorder, publish case studies' },
            { to: '/admin/bookings', label: 'Review Bookings', desc: 'Approve or decline 30-min WITA calls' },
            { to: '/admin/availability', label: 'Availability Rules', desc: 'Weekly hours & blocked dates' },
            { to: '/admin/chatbot', label: 'Chatbot Knowledge & Logs', desc: 'Ground AI responses & inspect logs' },
            { to: '/admin/media', label: 'Media Library', desc: 'Upload auto-optimized WebP assets' },
            { to: '/admin/settings', label: 'Profile & Settings', desc: 'Update bio, status, and social links' },
          ].map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="border border-line rounded p-4 bg-bg hover:border-ink transition-colors flex flex-col gap-1"
            >
              <span className="font-display text-base font-semibold text-ink">{card.label} ↗</span>
              <span className="text-sm text-gray-700">{card.desc}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
