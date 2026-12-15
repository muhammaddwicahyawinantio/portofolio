import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, GripVertical, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { adminApi } from '../api.js';
import { Button } from '../../../components/ui/Button.jsx';
import { SlideOverDrawer } from '../components/SlideOverDrawer.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { LocalizedField } from '../components/LocalizedField.jsx';
import { getLocalized, normalizeBilingual, type BilingualValue } from '../../../lib/i18n.js';
import { useToast } from '../components/toastContext.js';
import type { WorkImage, WorkItem } from '../../works/types.js';

interface WorkFormState {
  title: BilingualValue;
  slug: string;
  category: BilingualValue;
  year: string;
  shortDescription: BilingualValue;
  description: BilingualValue;
  image: WorkImage;
  tone: string;
  stack: string[];
  liveUrl: string;
  repoUrl: string;
  featured: boolean;
  published: boolean;
}

const EMPTY_FORM: WorkFormState = {
  title: { en: '', id: '' },
  slug: '',
  category: { en: '', id: '' },
  year: String(new Date().getFullYear()),
  shortDescription: { en: '', id: '' },
  description: { en: '', id: '' },
  image: { url: '', publicId: '', width: 1920, height: 1200, alt: '' },
  tone: '#cfcfcf',
  stack: [],
  liveUrl: '',
  repoUrl: '',
  featured: false,
  published: true,
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminWorksPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingWork, setEditingWork] = useState<WorkItem | null>(null);
  const [form, setForm] = useState<WorkFormState>(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [stackInput, setStackInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadingImage, setUploadingImage] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorkItem | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const listQuery = useQuery({
    queryKey: ['admin', 'works'],
    queryFn: async () => (await adminApi.listWorks()).data ?? [],
  });

  const works = useMemo(() => listQuery.data ?? [], [listQuery.data]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    works.forEach((w) => {
      if (w.category) set.add(w.category);
    });
    return ['all', ...Array.from(set)];
  }, [works]);

  const filteredWorks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return works.filter((w) => {
      const catMatch = categoryFilter === 'all' || w.category === categoryFilter;
      const qMatch =
        !q ||
        w.title.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q) ||
        (w.shortDescription || '').toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [works, search, categoryFilter]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'works'] });
    queryClient.invalidateQueries({ queryKey: ['public', 'works'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      if (editingWork) {
        return (await adminApi.updateWork(editingWork._id, payload)).data;
      }
      return (await adminApi.createWork(payload)).data;
    },
    onSuccess: () => {
      invalidateAll();
      toast.success(editingWork ? 'Work updated' : 'Work created');
      setDrawerOpen(false);
      setEditingWork(null);
      setForm(EMPTY_FORM);
      setErrors({});
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to save work');
    },
  });

  const publishMutation = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) =>
      (await adminApi.publishWork(id, published)).data,
    onMutate: async ({ id, published }) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'works'] });
      const prev = queryClient.getQueryData<WorkItem[]>(['admin', 'works']);
      queryClient.setQueryData<WorkItem[]>(['admin', 'works'], (old) =>
        (old ?? []).map((w) => (w._id === id ? { ...w, published } : w))
      );
      return { prev };
    },
    onSuccess: (updated) => {
      invalidateAll();
      toast.success(updated.published ? 'Work published' : 'Work unpublished');
    },
    onError: (err: Error, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['admin', 'works'], ctx.prev);
      toast.error(err.message || 'Failed to update status');
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (nextList: WorkItem[]) => {
      const payload = nextList.map((w, idx) => ({ id: w._id, order: idx }));
      return (await adminApi.reorderWorks(payload)).data;
    },
    onMutate: async (nextList) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'works'] });
      const prev = queryClient.getQueryData<WorkItem[]>(['admin', 'works']);
      queryClient.setQueryData<WorkItem[]>(
        ['admin', 'works'],
        nextList.map((w, idx) => ({ ...w, order: idx }))
      );
      return { prev };
    },
    onSuccess: () => {
      invalidateAll();
      toast.success('Works order updated');
    },
    onError: (err: Error, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['admin', 'works'], ctx.prev);
      toast.error(err.message || 'Failed to reorder works');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => (await adminApi.deleteWork(id)).data,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['admin', 'works'] });
      const prev = queryClient.getQueryData<WorkItem[]>(['admin', 'works']);
      queryClient.setQueryData<WorkItem[]>(['admin', 'works'], (old) =>
        (old ?? []).filter((w) => w._id !== id)
      );
      return { prev };
    },
    onSuccess: () => {
      invalidateAll();
      toast.success('Work deleted');
      setDeleteTarget(null);
    },
    onError: (err: Error, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['admin', 'works'], ctx.prev);
      toast.error(err.message || 'Failed to delete work');
    },
  });

  function openCreate() {
    setEditingWork(null);
    setForm(EMPTY_FORM);
    setSlugTouched(false);
    setStackInput('');
    setErrors({});
    setDrawerOpen(true);
  }

  function openEdit(work: WorkItem) {
    setEditingWork(work);
    setForm({
      title: normalizeBilingual(work.title),
      slug: work.slug,
      category: normalizeBilingual(work.category),
      year: String(work.year),
      shortDescription: normalizeBilingual(work.shortDescription),
      description: normalizeBilingual(work.description),
      image: work.image || { url: '', publicId: '', width: 1920, height: 1200, alt: '' },
      tone: work.tone || '#cfcfcf',
      stack: work.stack || [],
      liveUrl: work.liveUrl || '',
      repoUrl: work.repoUrl || '',
      featured: Boolean(work.featured),
      published: Boolean(work.published),
    });
    setSlugTouched(true);
    setStackInput('');
    setErrors({});
    setDrawerOpen(true);
  }

  async function handleImageUpload(file?: File | null) {
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      setErrors((prev) => ({ ...prev, image: 'Only JPG, PNG, or WebP files are allowed.' }));
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrors((prev) => ({ ...prev, image: 'Maximum image size is 5 MB.' }));
      return;
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });

    setUploadingImage(true);
    try {
      const res = await adminApi.uploadWorkImage(file, form.image.alt || form.title.en);
      if (res.data) {
        setForm((prev) => ({ ...prev, image: res.data }));
        toast.success('Image uploaded');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Image upload failed');
    } finally {
      setUploadingImage(false);
    }
  }

  function addStackTag(raw: string) {
    const clean = raw.trim();
    if (!clean) return;
    if (form.stack.includes(clean)) return;
    setForm((prev) => ({ ...prev, stack: [...prev.stack, clean] }));
    setStackInput('');
  }

  function handleStackKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addStackTag(stackInput);
    }
  }

  function validateForm(): boolean {
    const next: Record<string, string> = {};
    if (!form.title.en.trim()) next.title = 'Title (EN) is required';
    if (form.title.en.trim().length > 80) next.title = 'Max 80 characters';
    if (!form.slug.trim()) next.slug = 'Slug is required';
    else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) {
      next.slug = 'Slug must be lowercase alphanumeric with hyphens';
    }
    if (!form.category.en.trim()) next.category = 'Category (EN) is required';
    if (!form.year.trim()) next.year = 'Year is required';
    if (form.shortDescription.en.length > 80) next.shortDescription = 'Max 80 characters';
    if (!form.image.url.trim()) next.image = 'Cover image is required';
    if (!/^#[0-9a-fA-F]{6}$/.test(form.tone.trim())) next.tone = 'Valid hex color required';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validateForm()) return;
    saveMutation.mutate({
      title: { en: form.title.en.trim(), id: form.title.id.trim() },
      slug: form.slug.trim(),
      category: { en: form.category.en.trim(), id: form.category.id.trim() },
      year: form.year.trim(),
      shortDescription: { en: form.shortDescription.en.trim(), id: form.shortDescription.id.trim() },
      description: { en: form.description.en.trim(), id: form.description.id.trim() },
      image: {
        ...form.image,
        alt: form.image.alt?.trim() || `${form.title.en.trim()} preview`,
      },
      tone: form.tone.trim(),
      stack: form.stack,
      liveUrl: form.liveUrl.trim(),
      repoUrl: form.repoUrl.trim(),
      featured: form.featured,
      published: form.published,
    });
  }

  function moveWork(fromIdx: number, toIdx: number) {
    if (toIdx < 0 || toIdx >= works.length || fromIdx === toIdx) return;
    const next = [...works];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    reorderMutation.mutate(next);
  }

  const canReorder = !search.trim() && categoryFilter === 'all';
  const previewIndex = editingWork
    ? works.findIndex((w) => w._id === editingWork._id) + 1
    : works.length + 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="adm-mono adm-muted text-xs uppercase tracking-wider">WORKS SLIDER CMS</p>
          <h1 className="text-2xl font-semibold tracking-tight mt-1">Works ({works.length})</h1>
        </div>
        <Button size="md" onClick={openCreate}>
          <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" />
          Add Work
        </Button>
      </div>

      {/* Search & Category Filter */}
      <div className="adm-pane p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            className="h-4 w-4 adm-muted absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, category, or summary..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-transparent border border-[var(--adm-line)] rounded-md focus:outline-none focus:border-[var(--adm-ink)]"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-transparent border border-[var(--adm-line)] rounded-md focus:outline-none focus:border-[var(--adm-ink)]"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'all' ? 'All Categories' : cat}
            </option>
          ))}
        </select>

        {!canReorder && (
          <span className="adm-mono text-[11px] adm-muted">
            Clear search/filter to drag-and-drop reorder
          </span>
        )}
      </div>

      {/* Works List */}
      <div className="adm-pane overflow-hidden">
        {listQuery.isLoading ? (
          <div className="p-8 text-center adm-mono text-xs uppercase adm-muted">Loading works...</div>
        ) : filteredWorks.length === 0 ? (
          <div className="p-8 text-center adm-mono text-xs uppercase adm-muted">No works found</div>
        ) : (
          <ul className="divide-y divide-[var(--adm-line)]">
            {filteredWorks.map((work, idx) => (
              <li
                key={work._id}
                draggable={canReorder}
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => {
                  if (canReorder) e.preventDefault();
                }}
                onDrop={() => {
                  if (canReorder && dragIndex !== null) {
                    moveWork(dragIndex, idx);
                  }
                  setDragIndex(null);
                }}
                onDragEnd={() => setDragIndex(null)}
                className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-[var(--adm-hover)] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {canReorder && (
                    <span
                      className="cursor-grab adm-muted shrink-0"
                      title="Drag to reorder"
                      aria-hidden="true"
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                  )}

                  <div
                    className="w-20 h-12 rounded overflow-hidden border border-[var(--adm-line)] shrink-0"
                    style={{ backgroundColor: work.tone || '#cfcfcf' }}
                  >
                    {work.image?.url && (
                      <img
                        src={work.image.url}
                        alt={work.image.alt || getLocalized(work.title, 'en')}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="adm-mono text-xs adm-muted tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h2 className="font-medium text-sm truncate">{getLocalized(work.title, 'en')}</h2>
                      {work.featured && (
                        <span className="adm-mono text-[10px] uppercase px-2 py-0.5 rounded-full border border-[var(--adm-ink)]">
                          Featured
                        </span>
                      )}
                    </div>
                    <p className="text-xs adm-muted truncate mt-0.5">
                      {getLocalized(work.category, 'en')} · {work.year}
                      {getLocalized(work.shortDescription, 'en') ? ` — ${getLocalized(work.shortDescription, 'en')}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      publishMutation.mutate({ id: work._id, published: !work.published })
                    }
                    className={`adm-mono text-[11px] uppercase px-2.5 py-1 rounded-full border transition-colors ${
                      work.published
                        ? 'border-[var(--adm-ink)] bg-[var(--adm-ink)] text-[var(--adm-bg)]'
                        : 'border-[var(--adm-line)] adm-muted'
                    }`}
                  >
                    {work.published ? 'Published' : 'Draft'}
                  </button>

                  {canReorder && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Move ${work.title} up`}
                        disabled={idx === 0 || reorderMutation.isPending}
                        onClick={() => moveWork(idx, idx - 1)}
                        className="p-1.5 rounded border border-[var(--adm-line)] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${work.title} down`}
                        disabled={idx === filteredWorks.length - 1 || reorderMutation.isPending}
                        onClick={() => moveWork(idx, idx + 1)}
                        className="p-1.5 rounded border border-[var(--adm-line)] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <Button size="sm" variant="secondary" onClick={() => openEdit(work)}>
                    Edit
                  </Button>

                  <button
                    type="button"
                    aria-label={`Delete ${work.title}`}
                    onClick={() => setDeleteTarget(work)}
                    className="p-1.5 rounded border border-[var(--adm-line)] hover:border-red-500 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Add / Edit Drawer */}
      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        eyebrow={editingWork ? 'EDIT WORK' : 'NEW WORK'}
        title={editingWork ? editingWork.title : 'Create Work'}
        footer={
          <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="work-cms-form"
              disabled={saveMutation.isPending || uploadingImage}
            >
              {saveMutation.isPending ? 'Saving...' : editingWork ? 'Save changes' : 'Create work'}
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Live Minimap Row Preview */}
          <div>
            <p className="adm-mono text-[11px] uppercase adm-muted mb-2">
              Live Minimap Row Preview
            </p>
            <div className="grid grid-cols-[1fr_110px_1fr] items-stretch gap-3 p-3 bg-[#FFFFFF] text-[#0A0A0A] border border-[#E6E6E6]">
              <div className="h-[110px] flex flex-col justify-between text-[10.5px] font-semibold uppercase tracking-[0.04em] leading-tight min-w-0">
                <span className="font-mono tabular-nums">
                  {String(Math.max(1, previewIndex)).padStart(2, '0')}
                </span>
                <span className="truncate">{form.category.en || 'Category'}</span>
                <span className="truncate text-[#4A4A4A]">
                  {form.shortDescription.en || 'Short minimap description'}
                </span>
              </div>

              <div
                className="relative h-[110px] overflow-hidden"
                style={{ backgroundColor: form.tone || '#cfcfcf' }}
              >
                {form.image.url && (
                  <img
                    src={form.image.url}
                    alt={form.image.alt || form.title.en || 'Preview'}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              <div className="h-[110px] flex flex-col justify-between text-right text-[10.5px] font-semibold uppercase tracking-[0.04em] leading-tight min-w-0">
                <span className="truncate">{form.title.en || 'Project Title'}</span>
                <span className="font-mono tabular-nums">{form.year || '2026'}</span>
                <span aria-hidden="true" />
              </div>
            </div>
          </div>

          <form id="work-cms-form" onSubmit={handleSubmit} className="space-y-4">
            <LocalizedField
              label="Title"
              required
              value={form.title}
              error={errors.title}
              onChange={(next) => {
                setForm((prev) => ({
                  ...prev,
                  title: next,
                  slug: slugTouched ? prev.slug : toSlug(next.en),
                }));
              }}
            />

            <div>
              <label className="block text-xs font-medium mb-1">Slug *</label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((prev) => ({ ...prev, slug: e.target.value }));
                }}
                className="w-full px-3 py-2 text-sm font-mono bg-transparent border border-[var(--adm-line)] rounded-md"
              />
              {errors.slug && <p className="text-xs text-red-500 mt-1">{errors.slug}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <LocalizedField
                label="Category"
                required
                placeholder="E-commerce"
                value={form.category}
                error={errors.category}
                onChange={(next) => setForm((prev) => ({ ...prev, category: next }))}
              />
              <div>
                <label className="block text-xs font-medium mb-1">Year *</label>
                <input
                  type="text"
                  placeholder="2026"
                  value={form.year}
                  onChange={(e) => setForm((prev) => ({ ...prev, year: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-transparent border border-[var(--adm-line)] rounded-md"
                />
                {errors.year && <p className="text-xs text-red-500 mt-1">{errors.year}</p>}
              </div>
            </div>

            <LocalizedField
              label="Short Description (Minimap)"
              value={form.shortDescription}
              error={errors.shortDescription}
              onChange={(next) => setForm((prev) => ({ ...prev, shortDescription: next }))}
            />

            <LocalizedField
              label="Description (Detail Overlay)"
              multiline
              rows={4}
              value={form.description}
              onChange={(next) => setForm((prev) => ({ ...prev, description: next }))}
            />

            {/* Image Upload & URL */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium">Cover Image *</label>
                <span className="adm-mono text-[10px] adm-muted">
                  Ideal 16:10, min 1920px · JPG/PNG/WebP ≤ 5MB
                </span>
              </div>

              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium border border-[var(--adm-line)] rounded-md cursor-pointer hover:border-[var(--adm-ink)]">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploadingImage}
                    onChange={(e) => handleImageUpload(e.target.files?.[0])}
                  />
                </label>
                <input
                  type="text"
                  placeholder="Or paste image URL..."
                  value={form.image.url}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      image: { ...prev.image, url: e.target.value },
                    }))
                  }
                  className="flex-1 px-3 py-2 text-xs bg-transparent border border-[var(--adm-line)] rounded-md"
                />
              </div>
              {errors.image && <p className="text-xs text-red-500">{errors.image}</p>}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-medium mb-1">Image Alt Text</label>
                  <input
                    type="text"
                    value={form.image.alt || ''}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        image: { ...prev.image, alt: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 text-xs bg-transparent border border-[var(--adm-line)] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Placeholder Tone (Hex)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Placeholder color picker"
                      value={/^#[0-9a-fA-F]{6}$/.test(form.tone) ? form.tone : '#cfcfcf'}
                      onChange={(e) => setForm((prev) => ({ ...prev, tone: e.target.value }))}
                      className="h-8 w-10 p-0.5 bg-transparent border border-[var(--adm-line)] rounded"
                    />
                    <input
                      type="text"
                      value={form.tone}
                      onChange={(e) => setForm((prev) => ({ ...prev, tone: e.target.value }))}
                      className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-transparent border border-[var(--adm-line)] rounded-md"
                    />
                  </div>
                  {errors.tone && <p className="text-xs text-red-500 mt-1">{errors.tone}</p>}
                </div>
              </div>
            </div>

            {/* Stack Tags */}
            <div>
              <label className="block text-xs font-medium mb-1">Stack (Press Enter or comma)</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {form.stack.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs border border-[var(--adm-line)]"
                  >
                    {tag}
                    <button
                      type="button"
                      aria-label={`Remove ${tag}`}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          stack: prev.stack.filter((t) => t !== tag),
                        }))
                      }
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <input
                type="text"
                placeholder="Next.js, Tailwind CSS..."
                value={stackInput}
                onChange={(e) => setStackInput(e.target.value)}
                onKeyDown={handleStackKeyDown}
                onBlur={() => addStackTag(stackInput)}
                className="w-full px-3 py-2 text-sm bg-transparent border border-[var(--adm-line)] rounded-md"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Live URL (optional)</label>
                <input
                  type="text"
                  placeholder="https://..."
                  value={form.liveUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, liveUrl: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-transparent border border-[var(--adm-line)] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Repo URL (optional)</label>
                <input
                  type="text"
                  placeholder="https://github.com/..."
                  value={form.repoUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, repoUrl: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-transparent border border-[var(--adm-line)] rounded-md"
                />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-2">
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm((prev) => ({ ...prev, published: e.target.checked }))}
                />
                <span>Published</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                />
                <span>Featured on Landing (max 5)</span>
              </label>
            </div>
          </form>
        </div>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete work?"
        message={`"${deleteTarget?.title || ''}" will be permanently removed from the slider and database.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget._id)}
        isPending={deleteMutation.isPending}
      />
    </div>
  );
}
