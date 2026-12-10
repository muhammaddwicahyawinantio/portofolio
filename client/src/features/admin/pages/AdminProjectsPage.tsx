import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api.js';
import { Button } from '../../../components/ui/Button.jsx';
import { SlideOverDrawer } from '../components/SlideOverDrawer.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { useToast } from '../components/toastContext.js';

const EMPTY_FORM = {
  title: '',
  slug: '',
  summary: '',
  content: '',
  category: 'web-app',
  coverMediaId: null,
  coverUrl: '',
  tagsCsv: '',
  stackCsv: '',
  year: new Date().getFullYear(),
  role: 'Full Stack Developer',
  liveUrl: '',
  repoUrl: '',
  order: 0,
  featured: false,
  status: 'draft',
};

function splitCsv(value: unknown) {
  return String(value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function AdminProjectsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<Record<string, any>>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [uploading, setUploading] = useState(false);

  const listQuery = useQuery({
    queryKey: ['admin', 'projects', { page, search, statusFilter }],
    queryFn: () =>
      adminApi.list('projects', { page, limit: 10, q: search, status: statusFilter }),
  });

  const saveMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      editing
        ? adminApi.update('projects', editing._id, payload)
        : adminApi.create('projects', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'projects'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      queryClient.invalidateQueries({ queryKey: ['public', 'projects'] });
      toast.success(editing ? 'Project updated' : 'Project created');
      setDrawerOpen(false);
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to save project'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.remove('projects', id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'projects'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'media'] });
      queryClient.invalidateQueries({ queryKey: ['public', 'projects'] });
      toast.success('Project deleted');
      setDeleteTarget(null);
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to delete project'),
  });

  const projects: any[] = listQuery.data?.data || [];
  const meta = (listQuery.data?.meta || { page: 1, total: 0, totalPages: 1 }) as {
    page: number;
    total: number;
    totalPages: number;
  };

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDrawerOpen(true);
  }

  function openEdit(item: any) {
    setEditing(item);
    setForm({
      title: item.title || '',
      slug: item.slug || '',
      summary: item.summary || '',
      content: item.content || '',
      category: item.category || 'web-app',
      coverMediaId: item.coverMediaId || null,
      coverUrl: item.cover?.url || '',
      tagsCsv: (item.tags || []).join(', '),
      stackCsv: (item.stack || []).join(', '),
      year: item.year || new Date().getFullYear(),
      role: item.role || '',
      liveUrl: item.links?.live || '',
      repoUrl: item.links?.repo || '',
      order: item.order ?? 0,
      featured: Boolean(item.featured),
      status: item.status || 'draft',
    });
    setDrawerOpen(true);
  }

  async function handleCoverUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadMedia(file, form.title || file.name);
      setForm((prev) => ({
        ...prev,
        coverMediaId: res.data._id,
        coverUrl: res.data.url,
      }));
      queryClient.invalidateQueries({ queryKey: ['admin', 'media'] });
      toast.success('Cover uploaded & converted to WebP');
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const payload = {
      title: form.title,
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      summary: form.summary,
      content: form.content,
      category: form.category,
      coverMediaId: form.coverMediaId || null,
      tags: splitCsv(form.tagsCsv),
      stack: splitCsv(form.stackCsv),
      year: Number(form.year),
      role: form.role,
      links: { live: form.liveUrl.trim(), repo: form.repoUrl.trim() },
      order: Number(form.order) || 0,
      featured: Boolean(form.featured),
      status: form.status,
    };
    saveMutation.mutate(payload);
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="type-headline-lg text-ink">Projects</h1>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search title or tag..."
            aria-label="Search projects"
            className="w-56 bg-surface border border-line rounded-full px-4 py-2 text-sm text-ink placeholder:text-gray-500 focus:border-ink"
          />

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="bg-surface border border-line rounded-full px-4 py-2 type-mono-sm uppercase text-ink focus:border-ink"
          >
            <option value="all">ALL STATUS</option>
            <option value="published">PUBLISHED</option>
            <option value="draft">DRAFT</option>
          </select>

          <Button onClick={openCreate}>+ New project</Button>
        </div>
      </header>

      <section aria-label="Projects table" className="bg-surface border border-line rounded overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-bg">
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">PROJECT</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">STATUS</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">CATEGORY</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">YEAR</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700">ORDER</th>
                <th className="px-4 py-3 type-mono-sm uppercase text-gray-700 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {listQuery.isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center type-mono-sm text-gray-500">
                    LOADING PROJECTS...
                  </td>
                </tr>
              ) : projects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center type-mono-sm text-gray-500">
                    NO PROJECTS YET — CLICK &quot;+ NEW PROJECT&quot; TO CREATE ONE
                  </td>
                </tr>
              ) : (
                projects.map((p) => (
                  <tr key={p._id} className="hover:bg-bg transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.cover?.url ? (
                          <img
                            src={p.cover.url}
                            alt={p.title}
                            className="w-12 h-9 object-cover rounded-sm border border-line shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-9 rounded-sm border border-line bg-bg shrink-0" />
                        )}
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-ink">{p.title}</span>
                          <span className="type-mono-sm text-gray-500">/{p.slug}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          p.status === 'published'
                            ? 'inline-flex px-2.5 py-0.5 rounded-full bg-ink text-bg type-mono-sm uppercase'
                            : 'inline-flex px-2.5 py-0.5 rounded-full bg-surface text-ink border border-line type-mono-sm uppercase'
                        }
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 type-mono-sm uppercase text-gray-700">{p.category}</td>
                    <td className="px-4 py-3 type-mono-sm text-gray-700">{p.year}</td>
                    <td className="px-4 py-3 type-mono-sm text-gray-700">{p.order}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="px-3 py-1 rounded-sm border border-line bg-surface type-mono-sm uppercase text-ink hover:bg-ink hover:text-bg"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="px-3 py-1 rounded-sm border border-line bg-surface type-mono-sm uppercase text-gray-700 hover:bg-ink hover:text-bg"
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

        <div className="px-4 py-3 border-t border-line flex items-center justify-between gap-4 bg-surface">
          <span className="type-mono-sm uppercase text-gray-700">
            PAGE {meta.page} OF {meta.totalPages} · {meta.total} PROJECTS
          </span>
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-full border border-line type-mono-sm uppercase disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded-full border border-line type-mono-sm uppercase disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        eyebrow={editing ? 'EDIT PROJECT' : 'NEW PROJECT'}
        title={form.title || 'Untitled Project'}
        footer={
          <>
            <Button variant="subtle" size="sm" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="project-editor-form"
              size="sm"
              disabled={saveMutation.isPending || uploading}
            >
              {saveMutation.isPending ? 'Saving...' : 'Save'}
            </Button>
          </>
        }
      >
        <form id="project-editor-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="p-title" className="type-mono-sm uppercase text-gray-700">
                TITLE
              </label>
              <input
                id="p-title"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="p-slug" className="type-mono-sm uppercase text-gray-700">
                SLUG (AUTO IF EMPTY)
              </label>
              <input
                id="p-slug"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                className="w-full bg-bg border border-line rounded px-3 py-2 type-mono-sm text-ink"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="p-summary" className="type-mono-sm uppercase text-gray-700">
              SUMMARY
            </label>
            <input
              id="p-summary"
              required
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              className="w-full bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="p-content" className="type-mono-sm uppercase text-gray-700">
              CASE STUDY CONTENT (MARKDOWN)
            </label>
            <textarea
              id="p-content"
              rows={5}
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              className="w-full bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
            />
          </div>

          <div className="flex flex-col gap-1">
            <span className="type-mono-sm uppercase text-gray-700">COVER IMAGE</span>
            <div className="border border-dashed border-line rounded p-3 bg-bg flex items-center gap-3">
              {form.coverUrl ? (
                <img
                  src={form.coverUrl}
                  alt="Cover preview"
                  className="w-16 h-12 object-cover rounded-sm border border-line shrink-0"
                />
              ) : (
                <div className="w-16 h-12 rounded-sm border border-line bg-surface shrink-0" />
              )}
              <label className="cursor-pointer flex flex-col gap-0.5">
                <span className="text-sm font-medium text-ink">
                  {uploading ? 'Uploading & optimizing...' : 'Upload cover image'}
                </span>
                <span className="type-mono-sm uppercase text-gray-500">
                  PNG / JPG / WEBP · AUTO WEBP
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="sr-only"
                />
              </label>
              {form.coverUrl && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, coverMediaId: null, coverUrl: '' }))}
                  className="ml-auto type-mono-sm uppercase text-gray-700 hover:text-ink underline"
                >
                  Remove cover
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="p-cat" className="type-mono-sm uppercase text-gray-700">
                CATEGORY
              </label>
              <select
                id="p-cat"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full bg-bg border border-line rounded px-2.5 py-2 text-sm text-ink"
              >
                <option value="web-app">Web App</option>
                <option value="landing">Landing</option>
                <option value="3d">3D</option>
                <option value="dashboard">Dashboard</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="p-year" className="type-mono-sm uppercase text-gray-700">
                YEAR
              </label>
              <input
                id="p-year"
                type="number"
                required
                value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                className="w-full bg-bg border border-line rounded px-3 py-2 type-mono-sm text-ink"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="p-order" className="type-mono-sm uppercase text-gray-700">
                ORDER
              </label>
              <input
                id="p-order"
                type="number"
                value={form.order}
                onChange={(e) => setForm((f) => ({ ...f, order: e.target.value }))}
                className="w-full bg-bg border border-line rounded px-3 py-2 type-mono-sm text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="p-stack" className="type-mono-sm uppercase text-gray-700">
                STACK (COMMA SEPARATED)
              </label>
              <input
                id="p-stack"
                value={form.stackCsv}
                onChange={(e) => setForm((f) => ({ ...f, stackCsv: e.target.value }))}
                placeholder="React, Node.js, MongoDB"
                className="w-full bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="p-tags" className="type-mono-sm uppercase text-gray-700">
                TAGS (COMMA SEPARATED)
              </label>
              <input
                id="p-tags"
                value={form.tagsCsv}
                onChange={(e) => setForm((f) => ({ ...f, tagsCsv: e.target.value }))}
                placeholder="Web App, Editorial"
                className="w-full bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="p-live" className="type-mono-sm uppercase text-gray-700">
                LIVE URL
              </label>
              <input
                id="p-live"
                type="url"
                value={form.liveUrl}
                onChange={(e) => setForm((f) => ({ ...f, liveUrl: e.target.value }))}
                className="w-full bg-bg border border-line rounded px-3 py-2 type-mono-sm text-ink"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="p-repo" className="type-mono-sm uppercase text-gray-700">
                REPO URL
              </label>
              <input
                id="p-repo"
                type="url"
                value={form.repoUrl}
                onChange={(e) => setForm((f) => ({ ...f, repoUrl: e.target.value }))}
                className="w-full bg-bg border border-line rounded px-3 py-2 type-mono-sm text-ink"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-line">
            <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                className="w-4 h-4 accent-ink"
              />
              <span>Featured on Landing</span>
            </label>

            <button
              type="button"
              role="switch"
              aria-checked={form.status === 'published'}
              onClick={() =>
                setForm((f) => ({ ...f, status: f.status === 'published' ? 'draft' : 'published' }))
              }
              className="inline-flex items-center gap-2"
            >
              <span className="type-mono-sm uppercase text-ink">
                {form.status === 'published' ? 'PUBLISHED' : 'DRAFT'}
              </span>
              <span
                className={`w-11 h-6 rounded-full p-1 flex items-center transition-colors ${
                  form.status === 'published' ? 'bg-ink justify-end' : 'bg-line justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-surface" />
              </span>
            </button>
          </div>
        </form>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Delete "${deleteTarget?.title || ''}" permanently?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        isPending={deleteMutation.isPending}
      />
    </div>
  );
}
