import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Trash2, Upload } from 'lucide-react';
import { adminApi } from '../api.js';
import { Button } from '../../../components/ui/Button.jsx';
import { SlideOverDrawer } from '../components/SlideOverDrawer.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { LocalizedField } from '../components/LocalizedField.jsx';
import { getLocalized, normalizeBilingual, type BilingualValue } from '../../../lib/i18n.js';
import { useToast } from '../components/toastContext.js';
import { ASSET_3D_CATEGORIES } from '../../three-d/config/categories.js';
import { Asset3DViewer } from '../../three-d/components/Asset3DViewer.jsx';
import type { Asset3D } from '../../../types/domain.ts';

interface AssetFormState {
  title: BilingualValue;
  description: BilingualValue;
  category: string;
  tagsText: string;
  published: boolean;
}

const EMPTY_FORM: AssetFormState = {
  title: { en: '', id: '' },
  description: { en: '', id: '' },
  category: ASSET_3D_CATEGORIES[0],
  tagsText: '',
  published: true,
};

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function Admin3DAssetsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset3D | null>(null);
  const [form, setForm] = useState<AssetFormState>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<Asset3D | null>(null);
  const [glbProgress, setGlbProgress] = useState<Record<string, number>>({});
  const [uploadingPosterId, setUploadingPosterId] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: ['admin', 'assets-3d'],
    queryFn: async () => (await adminApi.listAssets3D()).data ?? [],
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'assets-3d'] });
    queryClient.invalidateQueries({ queryKey: ['public', 'assets-3d'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      if (editingAsset) {
        return (await adminApi.updateAsset3D(editingAsset._id, payload)).data;
      }
      return (await adminApi.createAsset3D(payload)).data;
    },
    onSuccess: (saved) => {
      invalidateAll();
      const savedTitle = saved ? getLocalized(saved.title, 'en') : form.title.en.trim();
      toast.success(
        editingAsset
          ? `Asset 3D "${savedTitle}" berhasil diperbarui.`
          : `Asset 3D "${savedTitle}" berhasil dibuat.`
      );
      setDrawerOpen(false);
      setEditingAsset(null);
      setForm(EMPTY_FORM);
    },
    onError: (err: Error) => {
      toast.error(
        editingAsset
          ? `Gagal memperbarui asset 3D: ${err.message || 'Terjadi kesalahan'}`
          : `Gagal membuat asset 3D: ${err.message || 'Terjadi kesalahan'}`
      );
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) =>
      (await adminApi.updateAsset3D(id, { published })).data,
    onSuccess: (updated) => {
      invalidateAll();
      toast.success(updated.published ? 'Asset published' : 'Asset unpublished');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to update publish status');
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (ids: string[]) => (await adminApi.reorderAssets3D(ids)).data,
    onSuccess: () => {
      invalidateAll();
      toast.success('Order updated');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to reorder assets');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => adminApi.deleteAsset3D(id),
    onSuccess: () => {
      const deletedTitle = deleteTarget ? getLocalized(deleteTarget.title, 'en') : 'Asset 3D';
      invalidateAll();
      toast.success(`Asset 3D "${deletedTitle}" beserta file berhasil dihapus.`);
      setDeleteTarget(null);
    },
    onError: (err: Error) => {
      toast.error(`Gagal menghapus asset 3D: ${err.message || 'Terjadi kesalahan'}`);
    },
  });

  const assets = listQuery.data ?? [];

  function openCreate() {
    setEditingAsset(null);
    setForm(EMPTY_FORM);
    setDrawerOpen(true);
  }

  function openEdit(asset: Asset3D) {
    setEditingAsset(asset);
    setForm({
      title: normalizeBilingual(asset.title),
      description: normalizeBilingual(asset.description),
      category: getLocalized(asset.category, 'en') || ASSET_3D_CATEGORIES[0],
      tagsText: (asset.tags || []).join(', '),
      published: asset.published,
    });
    setDrawerOpen(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const tags = form.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    saveMutation.mutate({
      title: { en: form.title.en.trim(), id: form.title.id.trim() },
      description: { en: form.description.en.trim(), id: form.description.id.trim() },
      category: form.category.trim() || 'Props',
      tags,
      published: form.published,
    });
  }

  async function handleGlbUpload(asset: Asset3D, file?: File | null) {
    if (!file) return;
    setGlbProgress((prev) => ({ ...prev, [asset._id]: 1 }));
    try {
      await adminApi.uploadAsset3DGlb(asset._id, file, (pct) => {
        setGlbProgress((prev) => ({ ...prev, [asset._id]: Math.max(1, pct) }));
      });
      invalidateAll();
      toast.success(`GLB uploaded for "${getLocalized(asset.title, 'en')}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload GLB');
    } finally {
      setGlbProgress((prev) => {
        const next = { ...prev };
        delete next[asset._id];
        return next;
      });
    }
  }

  async function handlePosterUpload(asset: Asset3D, file?: File | null) {
    if (!file) return;
    setUploadingPosterId(asset._id);
    try {
      await adminApi.uploadAsset3DPoster(asset._id, file);
      invalidateAll();
      toast.success(`Poster updated for "${getLocalized(asset.title, 'en')}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload poster');
    } finally {
      setUploadingPosterId(null);
    }
  }

  function moveAsset(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= assets.length) return;
    const ids = assets.map((a) => a._id);
    const [moved] = ids.splice(index, 1);
    if (!moved) return;
    ids.splice(targetIndex, 0, moved);
    reorderMutation.mutate(ids);
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="type-mono-sm uppercase text-gray-700">
          CMS · /3D LAB ({assets.length})
        </span>
        <Button variant="primary" size="sm" onClick={openCreate}>
          + New 3D Asset
        </Button>
      </div>

      {listQuery.isLoading ? (
        <div className="p-8 border border-line rounded bg-surface">
          <span className="type-mono-sm uppercase text-gray-700">Loading 3D assets...</span>
        </div>
      ) : listQuery.isError ? (
        <div className="p-8 border border-line rounded bg-surface flex flex-col items-start gap-3">
          <span className="type-mono-sm uppercase text-ink">Failed to load 3D assets</span>
          <Button variant="subtle" size="sm" onClick={() => listQuery.refetch()}>
            Retry
          </Button>
        </div>
      ) : assets.length === 0 ? (
        <div className="p-10 border border-dashed border-line rounded bg-surface text-center">
          <span className="type-mono-sm uppercase text-gray-700">No 3D assets yet.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {assets.map((asset, index) => {
            const pct = glbProgress[asset._id];
            const isUploadingGlb = typeof pct === 'number';
            const displayTitle = getLocalized(asset.title, 'en');
            const displayCategory = getLocalized(asset.category, 'en') || 'Props';

            return (
              <article
                key={asset._id}
                className="adm-pane rounded-[18px] overflow-hidden flex flex-col"
              >
                <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] border-b border-[var(--adm-line)]">
                  <div className="h-44 bg-bg sm:border-r border-b sm:border-b-0 border-[var(--adm-line)]">
                    <Asset3DViewer
                      title={displayTitle}
                      glbUrl={asset.glbUrl}
                      posterUrl={asset.posterUrl}
                      variantIndex={index}
                      interactive={false}
                      active={!drawerOpen}
                    />
                  </div>

                  <div className="p-4 flex flex-col justify-between gap-2 min-w-0">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="type-mono-sm uppercase text-gray-700 truncate">
                          #{index + 1} · {displayCategory}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            togglePublishMutation.mutate({
                              id: asset._id,
                              published: !asset.published,
                            })
                          }
                          className={`px-2 py-0.5 rounded-full border type-mono-sm uppercase ${
                            asset.published
                              ? 'border-ink bg-ink text-bg'
                              : 'border-line bg-bg text-gray-700'
                          }`}
                        >
                          {asset.published ? 'Published' : 'Draft'}
                        </button>
                      </div>

                      <h2 className="font-display text-lg font-semibold text-ink truncate">
                        {displayTitle}
                      </h2>

                      {asset.glbUrl ? (
                        <span className="type-mono-sm text-gray-700">
                          GLB READY · {formatFileSize(asset.glbSize)}
                        </span>
                      ) : (
                        <span className="type-mono-sm uppercase text-gray-500">
                          Belum ada file GLB (Placeholder)
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveAsset(index, -1)}
                        disabled={index === 0 || reorderMutation.isPending}
                        aria-label={`Move ${displayTitle} up`}
                        className="p-1.5 rounded border border-line bg-bg hover:border-ink disabled:opacity-40"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveAsset(index, 1)}
                        disabled={index === assets.length - 1 || reorderMutation.isPending}
                        aria-label={`Move ${displayTitle} down`}
                        className="p-1.5 rounded border border-line bg-bg hover:border-ink disabled:opacity-40"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <Button variant="subtle" size="sm" onClick={() => openEdit(asset)}>
                        Edit
                      </Button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(asset)}
                        aria-label={`Delete ${displayTitle}`}
                        className="p-1.5 rounded border border-line bg-bg text-ink hover:bg-ink hover:text-bg hover:border-ink transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Upload Actions */}
                <div className="p-3 bg-bg flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-ink bg-ink text-bg text-xs font-medium cursor-pointer hover:bg-surface hover:text-ink transition-colors">
                      <Upload size={12} />
                      <span>
                        {isUploadingGlb
                          ? `Uploading ${pct}%`
                          : asset.glbUrl
                            ? 'Replace .GLB'
                            : 'Upload .GLB'}
                      </span>
                      <input
                        type="file"
                        accept=".glb,model/gltf-binary"
                        disabled={isUploadingGlb}
                        onChange={(e) => {
                          void handleGlbUpload(asset, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                        className="sr-only"
                      />
                    </label>

                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-line bg-surface text-ink text-xs font-medium cursor-pointer hover:border-ink transition-colors">
                      <span>
                        {uploadingPosterId === asset._id
                          ? 'Uploading...'
                          : asset.posterUrl
                            ? 'Replace Poster'
                            : 'Upload Poster'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingPosterId === asset._id}
                        onChange={(e) => {
                          void handlePosterUpload(asset, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {isUploadingGlb && (
                    <div className="w-full h-1.5 bg-line rounded-full overflow-hidden">
                      <div
                        className="h-full bg-ink transition-[width] duration-150"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        eyebrow="3D ASSET METADATA"
        title={editingAsset ? `Edit: ${getLocalized(editingAsset.title, 'en')}` : 'New 3D Asset'}
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="subtle" size="sm" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="asset-3d-form"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? 'Saving...' : 'Save Asset'}
            </Button>
          </div>
        }
      >
        <form id="asset-3d-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <LocalizedField
            label="Title"
            required
            value={form.title}
            onChange={(next) => setForm((f) => ({ ...f, title: next }))}
          />

          <label className="flex flex-col gap-1.5">
            <span className="type-mono-sm uppercase text-gray-700">Category *</span>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="px-3 py-2 rounded border border-line bg-bg text-ink text-sm focus:border-ink focus:outline-none"
            >
              {ASSET_3D_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <LocalizedField
            label="Description"
            multiline
            rows={3}
            value={form.description}
            onChange={(next) => setForm((f) => ({ ...f, description: next }))}
          />

          <label className="flex flex-col gap-1.5">
            <span className="type-mono-sm uppercase text-gray-700">Tags (comma-separated)</span>
            <input
              type="text"
              value={form.tagsText}
              placeholder="rigged, pbr, hard-surface"
              onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
              className="px-3 py-2 rounded border border-line bg-bg text-ink text-sm focus:border-ink focus:outline-none"
            />
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
              className="w-4 h-4 accent-ink"
            />
            <span className="type-mono-sm uppercase text-ink">Published on /3d</span>
          </label>
        </form>
      </SlideOverDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete 3D Asset?"
        message={
          deleteTarget
            ? `Delete "${getLocalized(deleteTarget.title, 'en')}" and remove its uploaded .glb and poster files from storage?`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget._id);
        }}
        isPending={deleteMutation.isPending}
      />
    </div>
  );
}
