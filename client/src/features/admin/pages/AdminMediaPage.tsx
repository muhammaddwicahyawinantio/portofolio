import { useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api.js';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { useToast } from '../components/toastContext.js';

export function AdminMediaPage() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [uploading, setUploading] = useState(false);

  const query = useQuery({
    queryKey: ['admin', 'media'],
    queryFn: () => adminApi.list('media', { limit: 40 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.remove('media', id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'media'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'projects'] });
      queryClient.invalidateQueries({ queryKey: ['public', 'projects'] });
      setDeleteTarget(null);
      toast.success('Media deleted');
    },
    onError: (err: Error) => toast.error(err.message || 'Delete failed'),
  });

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await adminApi.uploadMedia(file, file.name);
      queryClient.invalidateQueries({ queryKey: ['admin', 'media'] });
      toast.success('Image uploaded & optimized to WebP');
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  const items: any[] = query.data?.data || [];

  return (
    <div className="flex flex-col gap-gutter-md">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="type-headline-lg text-ink">Media Library</h1>
        <label className="cursor-pointer inline-flex items-center px-5 py-2.5 rounded-full bg-ink text-bg border border-ink hover:bg-surface hover:text-ink text-sm font-medium transition-colors">
          <span>{uploading ? 'Uploading...' : '+ Upload image'}</span>
          <input type="file" accept="image/*" onChange={handleUpload} className="sr-only" />
        </label>
      </header>

      {query.isLoading ? (
        <span className="type-mono-sm text-gray-500">LOADING MEDIA...</span>
      ) : items.length === 0 ? (
        <div className="bg-surface border border-line rounded p-12 text-center type-mono-sm text-gray-500">
          NO MEDIA UPLOADED YET
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((m: any) => (
            <article
              key={m._id}
              className="bg-surface border border-line rounded overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-bg border-b border-line overflow-hidden">
                <img src={m.url} alt={m.alt || m.originalName} className="w-full h-full object-cover" />
              </div>
              <div className="p-3 flex flex-col gap-2">
                <span className="text-xs font-medium text-ink truncate">{m.originalName}</span>
                <span className="type-mono-sm text-gray-500">
                  {m.width}×{m.height} · {Math.round((m.sizeBytes || 0) / 1024)} KB
                </span>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(m.url);
                      toast.success('URL copied');
                    }}
                    className="type-mono-sm uppercase text-ink hover:underline"
                  >
                    Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(m)}
                    className="type-mono-sm uppercase text-gray-700 hover:text-ink"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Media"
        message="Delete this file from storage and clear references?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        isPending={deleteMutation.isPending}
      />
    </div>
  );
}
