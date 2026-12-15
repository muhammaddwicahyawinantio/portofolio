import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';
import { adminApi } from '../api.js';
import { Button } from '../../../components/ui/Button.jsx';
import { ResourceCrudPage } from '../components/ResourceCrudPage.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { SlideOverDrawer } from '../components/SlideOverDrawer.jsx';
import { useToast } from '../components/toastContext.js';

const splitCsv = (v: unknown) =>
  String(v || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

function getLangBadge(doc: any): 'EN+ID' | 'EN' | 'ID' {
  const hasEn = Boolean((doc.titleEn || doc.title || '').trim() && (doc.contentEn || doc.content || '').trim());
  const hasId = Boolean((doc.titleId || '').trim() && (doc.contentId || '').trim());
  if (hasEn && hasId) return 'EN+ID';
  if (hasId && !hasEn) return 'ID';
  return 'EN';
}

function formatLocation(session: any): string {
  const city = session.city && session.city !== 'Unknown' ? session.city : '';
  const country = session.country || 'Local';
  if (country === 'Local' && !city) return 'Local / Unknown';
  return city ? `${city}, ${country}` : country;
}

function ChatLogsTab() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [knowledgeFilter, setKnowledgeFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const listQuery = useQuery({
    queryKey: [
      'admin',
      'chat-sessions',
      { page, search, knowledgeFilter, countryFilter, dateFilter },
    ],
    queryFn: () =>
      adminApi.listChatSessions({
        page,
        limit: 15,
        q: search,
        usedKnowledge: knowledgeFilter === 'all' ? undefined : knowledgeFilter,
        country: countryFilter === 'all' ? undefined : countryFilter,
        date: dateFilter || undefined,
      }),
  });

  const detailQuery = useQuery({
    queryKey: ['admin', 'chat-session-detail', selectedSessionId],
    queryFn: async () => (await adminApi.getChatSessionDetail(selectedSessionId!)).data,
    enabled: Boolean(selectedSessionId),
  });

  const deleteOne = useMutation({
    mutationFn: (sessionId: string) => adminApi.deleteChatSession(sessionId),
    onSuccess: (_data, sessionId) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      if (selectedSessionId === sessionId) setSelectedSessionId(null);
      toast.success('Session log deleted');
    },
    onError: (err: Error) => toast.error(err.message || 'Delete failed'),
  });

  const clearAll = useMutation({
    mutationFn: () => adminApi.clearChatSessions(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'chat-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      setSelectedSessionId(null);
      setConfirmClear(false);
      toast.success('Semua chat log dihapus permanen');
    },
    onError: (err: Error) => toast.error(err.message || 'Clear failed'),
  });

  const sessions: any[] = listQuery.data?.data || [];
  const meta = (listQuery.data?.meta || {
    page: 1,
    total: 0,
    totalPages: 1,
    retentionDays: 30,
    countries: [] as string[],
  }) as {
    page: number;
    total: number;
    totalPages: number;
    retentionDays: number;
    countries: string[];
  };

  const detailSession = detailQuery.data?.session;
  const detailMessages: any[] = detailQuery.data?.messages || [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="type-mono-sm uppercase text-gray-700">
          Log dihapus otomatis setiap {meta.retentionDays} hari
        </span>
        {sessions.length > 0 && (
          <Button variant="subtle" size="sm" onClick={() => setConfirmClear(true)}>
            Hapus semua log
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search IP, lokasi, atau pesan..."
          aria-label="Search chat logs"
          className="adm-input"
        />

        <select
          value={knowledgeFilter}
          onChange={(e) => {
            setKnowledgeFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter Pakai Knowledge"
          className="adm-select"
        >
          <option value="all">SEMUA SUMBER</option>
          <option value="true">PAKAI KNOWLEDGE (KB)</option>
          <option value="false">GENERAL ONLY</option>
        </select>

        <select
          value={countryFilter}
          onChange={(e) => {
            setCountryFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter negara"
          className="adm-select"
        >
          <option value="all">SEMUA NEGARA</option>
          {(meta.countries || []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter tanggal"
          className="adm-input"
        />
      </div>

      {/* Sessions Table */}
      <section className="bg-surface border border-line rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-bg">
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">IP</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">LOKASI</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">PESAN</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">KNOWLEDGE</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">TERAKHIR</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center type-mono-sm text-gray-500">
                    {listQuery.isLoading ? 'LOADING...' : 'BELUM ADA CHAT LOG'}
                  </td>
                </tr>
              ) : (
                sessions.map((sess: any) => (
                  <tr
                    key={sess.sessionId}
                    onClick={() => setSelectedSessionId(sess.sessionId)}
                    className="hover:bg-bg cursor-pointer align-middle"
                  >
                    <td className="px-4 py-3 type-mono-sm text-ink">{sess.ip || 'unknown'}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{formatLocation(sess)}</td>
                    <td className="px-4 py-3 type-mono-sm text-ink tabular-nums">
                      {sess.messageCount ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      {sess.usedKnowledge ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-ink bg-ink text-bg type-mono-sm text-[10px] uppercase">
                          <BookOpen size={10} aria-hidden="true" />
                          <span>KB</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-line bg-bg text-gray-700 type-mono-sm text-[10px] uppercase">
                          General
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 type-mono-sm text-gray-700 tabular-nums">
                      {sess.lastMessageAt
                        ? new Date(sess.lastMessageAt).toLocaleString('id-ID', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })
                        : '-'}
                    </td>
                    <td
                      className="px-4 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedSessionId(sess.sessionId)}
                          className="px-3 py-1 rounded-sm border border-line type-mono-sm uppercase hover:bg-ink hover:text-bg"
                        >
                          Lihat
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteOne.mutate(sess.sessionId)}
                          className="px-3 py-1 rounded-sm border border-line type-mono-sm uppercase hover:bg-ink hover:text-bg"
                        >
                          Del
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="type-mono-sm text-gray-700 tabular-nums">
            PAGE {meta.page} / {meta.totalPages} ({meta.total} SESSIONS)
          </span>
          <div className="flex gap-2">
            <Button
              variant="subtle"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <Button
              variant="subtle"
              size="sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Conversation Detail Drawer */}
      <SlideOverDrawer
        open={Boolean(selectedSessionId)}
        onClose={() => setSelectedSessionId(null)}
        title={detailSession ? `SESI · ${detailSession.ip || 'unknown'}` : 'DETAIL PERCAKAPAN'}
      >
        {detailQuery.isLoading ? (
          <span className="type-mono-sm text-gray-500">LOADING CONVERSATION...</span>
        ) : (
          <div className="flex flex-col gap-4">
            {detailSession && (
              <div className="p-3 rounded border border-line bg-bg flex flex-col gap-1 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="type-mono-sm uppercase text-gray-700">LOKASI</span>
                  <span className="text-ink">{formatLocation(detailSession)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="type-mono-sm uppercase text-gray-700">BAHASA</span>
                  <span className="type-mono-sm uppercase text-ink">
                    {String(detailSession.lang || 'en').toUpperCase()}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="type-mono-sm uppercase text-gray-700">SESSION ID</span>
                  <span className="type-mono-sm text-gray-700 truncate max-w-[220px]">
                    {detailSession.sessionId}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3">
              {detailMessages.map((m: any) => (
                <div
                  key={m._id}
                  className={`flex flex-col gap-1 ${
                    m.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-ink text-bg'
                        : 'bg-bg border border-line text-ink'
                    }`}
                  >
                    {m.content}
                  </div>
                  {m.role === 'assistant' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {m.usedKnowledge && Array.isArray(m.sources) && m.sources.length > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-ink bg-ink text-bg type-mono-sm text-[10px] uppercase">
                          <BookOpen size={10} aria-hidden="true" />
                          <span>
                            KB · {m.sources.map((s: any) => s.title).join(', ')}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-line bg-bg text-gray-700 type-mono-sm text-[10px] uppercase">
                          General
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </SlideOverDrawer>

      <ConfirmDialog
        open={confirmClear}
        title="Hapus Semua Chat Log"
        message="Hapus seluruh sesi dan percakapan chat secara permanen tanpa backup?"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => clearAll.mutate()}
        isPending={clearAll.isPending}
      />
    </div>
  );
}

export function AdminChatbotPage() {
  const [tab, setTab] = useState('knowledge');

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-end gap-4 border-b border-line pb-4">
        <div role="tablist" className="inline-flex gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'knowledge'}
            onClick={() => setTab('knowledge')}
            className={`px-4 py-1.5 rounded-full type-mono-sm uppercase border ${
              tab === 'knowledge'
                ? 'bg-ink text-bg border-ink'
                : 'bg-surface text-ink border-line'
            }`}
          >
            Knowledge Base
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'logs'}
            onClick={() => setTab('logs')}
            className={`px-4 py-1.5 rounded-full type-mono-sm uppercase border ${
              tab === 'logs'
                ? 'bg-ink text-bg border-ink'
                : 'bg-surface text-ink border-line'
            }`}
          >
            Chat Logs
          </button>
        </div>
      </div>

      {tab === 'knowledge' ? (
        <ResourceCrudPage
          resource="knowledge"
          title="Knowledge Documents"
          singularTitle="Document"
          columns={[
            {
              key: 'title',
              label: 'TITLE',
              render: (d) => {
                const displayTitle = d.titleEn || d.titleId || d.title || 'Untitled';
                const langBadge = getLangBadge(d);
                return (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink">{displayTitle}</span>
                    <span className="px-1.5 py-0.5 rounded-full border border-line bg-bg type-mono-sm text-[10px] uppercase text-gray-700">
                      {langBadge}
                    </span>
                    {d.source === 'seed' && (
                      <span className="px-1.5 py-0.5 rounded-full border border-ink bg-ink text-bg type-mono-sm text-[10px] uppercase">
                        SEED
                      </span>
                    )}
                  </div>
                );
              },
            },
            { key: 'category', label: 'CATEGORY' },
            {
              key: 'isActive',
              label: 'ACTIVE',
              render: (d) => (d.isActive ? 'ACTIVE' : 'DISABLED'),
            },
          ]}
          defaultValues={{
            slug: '',
            titlePair: { en: '', id: '' },
            category: 'general',
            contentPair: { en: '', id: '' },
            keywords: '',
            isActive: true,
          }}
          fromItem={(d) => ({
            ...d,
            slug: d.slug || '',
            titlePair: {
              en: d.titleEn || d.title || '',
              id: d.titleId || '',
            },
            contentPair: {
              en: d.contentEn || d.content || '',
              id: d.contentId || '',
            },
            keywords: d.keywords || (d.tags || []).join(', '),
          })}
          toPayload={({ titlePair, contentPair, keywords, slug, category, isActive }) => {
            const titleEn = String(titlePair?.en || '').trim();
            const titleId = String(titlePair?.id || '').trim();
            const contentEn = String(contentPair?.en || '').trim();
            const contentId = String(contentPair?.id || '').trim();
            return {
              ...(String(slug || '').trim() ? { slug: String(slug).trim() } : {}),
              title: titleEn || titleId,
              titleEn,
              titleId,
              category,
              content: contentEn || contentId,
              contentEn,
              contentId,
              keywords: String(keywords || '').trim(),
              tags: splitCsv(keywords),
              isActive: Boolean(isActive),
            };
          }}
          fields={[
            { name: 'slug', label: 'Slug (optional)', placeholder: 'e.g. about-dwi' },
            { name: 'titlePair', label: 'Title (EN / ID)', type: 'localized' },
            {
              name: 'category',
              label: 'Category',
              type: 'select',
              options: [
                { value: 'general', label: 'General' },
                { value: 'profile', label: 'Profile' },
                { value: 'expertise', label: 'Expertise' },
                { value: 'skills', label: 'Skills' },
                { value: 'services', label: 'Services' },
                { value: 'pricing', label: 'Pricing' },
                { value: 'projects', label: 'Projects' },
                { value: 'experience', label: 'Experience' },
                { value: 'education', label: 'Education' },
                { value: 'process', label: 'Process' },
                { value: 'availability', label: 'Availability' },
                { value: 'faq', label: 'FAQ' },
                { value: 'technical', label: 'Technical' },
              ],
            },
            {
              name: 'contentPair',
              label: 'Content (EN / ID)',
              type: 'localized-textarea',
              rows: 6,
            },
            {
              name: 'keywords',
              label: 'Keywords (EN + ID, comma separated)',
              placeholder: 'price, harga, biaya, cost',
            },
            {
              name: 'isActive',
              label: 'Status',
              type: 'checkbox',
              checkboxLabel: 'Active for AI retrieval',
            },
          ]}
        />
      ) : (
        <ChatLogsTab />
      )}
    </div>
  );
}
