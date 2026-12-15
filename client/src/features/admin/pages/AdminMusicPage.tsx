import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Music, Trash2, Upload } from 'lucide-react';
import { adminApi } from '../api.js';
import { useToast } from '../components/toastContext.js';
import {
  AdminConfirmDialog,
  Bone,
  EmptyState,
  ErrorState,
  Field,
  Pane,
  Sheet,
  StatusDot,
} from '../ui/index.js';
import type { Track } from '../../../types/domain.ts';

interface TrackFormState {
  title: string;
  artist: string;
  published: boolean;
}

const EMPTY_FORM: TrackFormState = {
  title: '',
  artist: '',
  published: true,
};

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminMusicPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [form, setForm] = useState<TrackFormState>(EMPTY_FORM);
  const [pendingThumb, setPendingThumb] = useState<File | null>(null);
  const [pendingAudio, setPendingAudio] = useState<File | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Track | null>(null);
  const [audioProgress, setAudioProgress] = useState<Record<string, number>>({});
  const [uploadingThumbId, setUploadingThumbId] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: ['admin', 'tracks'],
    queryFn: async () => (await adminApi.listTracks()).data ?? [],
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'tracks'] });
    queryClient.invalidateQueries({ queryKey: ['public', 'tracks'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (payload: TrackFormState) => {
      const saved = editingTrack
        ? (await adminApi.updateTrack(editingTrack._id, payload)).data
        : (await adminApi.createTrack(payload)).data;

      if (pendingThumb) {
        await adminApi.uploadTrackThumbnail(saved._id, pendingThumb);
      }
      if (pendingAudio) {
        setAudioProgress((prev) => ({ ...prev, [saved._id]: 1 }));
        await adminApi.uploadTrackAudio(saved._id, pendingAudio, (pct) => {
          setAudioProgress((prev) => ({ ...prev, [saved._id]: Math.max(1, pct) }));
        });
      }
      return saved;
    },
    onSuccess: (_data, _vars) => {
      invalidateAll();
      toast.success(editingTrack ? 'Track updated' : 'Track created');
      setSheetOpen(false);
      setEditingTrack(null);
      setForm(EMPTY_FORM);
      setPendingThumb(null);
      setPendingAudio(null);
      setAudioProgress({});
    },
    onError: (err: Error) => {
      setAudioProgress({});
      toast.error(err.message || 'Failed to save track');
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: async ({ id, published }: { id: string; published: boolean }) =>
      (await adminApi.updateTrack(id, { published })).data,
    onSuccess: (updated) => {
      invalidateAll();
      toast.success(updated.published ? 'Track published' : 'Track unpublished');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to update publish status');
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (ids: string[]) => (await adminApi.reorderTracks(ids)).data,
    onSuccess: () => {
      invalidateAll();
      toast.success('Playlist order updated');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to reorder tracks');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => adminApi.deleteTrack(id),
    onSuccess: () => {
      invalidateAll();
      toast.success('Track and files deleted');
      setDeleteTarget(null);
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to delete track');
    },
  });

  const tracks = listQuery.data ?? [];

  function openCreate() {
    setEditingTrack(null);
    setForm(EMPTY_FORM);
    setPendingThumb(null);
    setPendingAudio(null);
    setSheetOpen(true);
  }

  function openEdit(track: Track) {
    setEditingTrack(track);
    setForm({
      title: track.title,
      artist: track.artist,
      published: track.published,
    });
    setPendingThumb(null);
    setPendingAudio(null);
    setSheetOpen(true);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    saveMutation.mutate({
      title: form.title.trim(),
      artist: form.artist.trim(),
      published: form.published,
    });
  }

  async function handleAudioUpload(track: Track, file?: File | null) {
    if (!file) return;
    setAudioProgress((prev) => ({ ...prev, [track._id]: 1 }));
    try {
      await adminApi.uploadTrackAudio(track._id, file, (pct) => {
        setAudioProgress((prev) => ({ ...prev, [track._id]: Math.max(1, pct) }));
      });
      invalidateAll();
      toast.success(`MP3 uploaded for "${track.title}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload MP3');
    } finally {
      setAudioProgress((prev) => {
        const next = { ...prev };
        delete next[track._id];
        return next;
      });
    }
  }

  async function handleThumbUpload(track: Track, file?: File | null) {
    if (!file) return;
    setUploadingThumbId(track._id);
    try {
      await adminApi.uploadTrackThumbnail(track._id, file);
      invalidateAll();
      toast.success(`Thumbnail updated for "${track.title}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload thumbnail');
    } finally {
      setUploadingThumbId(null);
    }
  }

  function moveTrack(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= tracks.length) return;
    const ids = tracks.map((t) => t._id);
    const [moved] = ids.splice(index, 1);
    if (!moved) return;
    ids.splice(targetIndex, 0, moved);
    reorderMutation.mutate(ids);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="adm-muted text-[13.5px]">
          Manage the &ldquo;What I listen to while I work&rdquo; playlist shown at the end of
          About.
        </p>
        <button type="button" onClick={openCreate} className="adm-btn adm-btn-ink adm-btn-sm">
          + New Track
        </button>
      </div>

      {listQuery.isLoading ? (
        <Pane className="p-5 grid gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Bone className="w-12 h-12 rounded-[12px]" />
              <div className="flex-1 grid gap-2">
                <Bone className="h-3.5 w-40" />
                <Bone className="h-2.5 w-28" />
              </div>
            </div>
          ))}
        </Pane>
      ) : listQuery.isError ? (
        <ErrorState
          title="Failed to load tracks"
          description="Could not fetch the work music playlist."
          onRetry={() => listQuery.refetch()}
        />
      ) : tracks.length === 0 ? (
        <Pane>
          <EmptyState
            title="No tracks yet"
            description="Add a track or run the dummy music seed to test the player."
            action={
              <button type="button" onClick={openCreate} className="adm-btn adm-btn-ink adm-btn-sm">
                + New Track
              </button>
            }
          />
        </Pane>
      ) : (
        <div className="grid gap-3">
          {tracks.map((track, index) => {
            const pct = audioProgress[track._id];
            const isUploadingAudio = typeof pct === 'number';

            return (
              <Pane key={track._id} className="p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-4">
                  {/* Cover */}
                  <div className="w-16 h-16 rounded-[12px] overflow-hidden border border-[var(--adm-line)] bg-[var(--adm-well)] shrink-0 grid place-items-center">
                    {track.thumbnailUrl ? (
                      <img
                        src={track.thumbnailUrl}
                        alt={track.title}
                        className="w-full h-full object-cover grayscale"
                      />
                    ) : (
                      <Music size={20} className="adm-faint" aria-hidden="true" />
                    )}
                  </div>

                  {/* Metadata */}
                  <div className="min-w-0 flex-1 basis-[200px] flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="adm-mono adm-faint text-[11px]">
                        #{index + 1}
                      </span>
                      <h2 className="text-[15px] font-semibold truncate">{track.title}</h2>
                      {track.seedKey && (
                        <span className="adm-count">Dummy</span>
                      )}
                    </div>
                    <p className="adm-muted text-[13px] truncate">{track.artist}</p>
                    <div className="flex flex-wrap items-center gap-3 pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          togglePublishMutation.mutate({
                            id: track._id,
                            published: !track.published,
                          })
                        }
                        className="border-0 bg-transparent p-0 text-inherit"
                      >
                        <StatusDot
                          variant={track.published ? 'on' : 'off'}
                          label={track.published ? 'Published' : 'Draft'}
                        />
                      </button>
                      {track.audioUrl ? (
                        <span className="adm-mono adm-faint text-[11px]">
                          MP3 · {formatFileSize(track.audioSize)}
                        </span>
                      ) : (
                        <span className="adm-mono text-[11px] text-[var(--adm-warn)]">
                          No audio yet
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Native audio preview */}
                  {track.audioUrl && (
                    <audio
                      controls
                      preload="none"
                      src={track.audioUrl}
                      aria-label={`Preview ${track.title}`}
                      className="h-9 max-w-[230px] w-full sm:w-auto"
                    />
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={() => moveTrack(index, -1)}
                      disabled={index === 0 || reorderMutation.isPending}
                      aria-label={`Move ${track.title} up`}
                      className="adm-icon-btn"
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveTrack(index, 1)}
                      disabled={index === tracks.length - 1 || reorderMutation.isPending}
                      aria-label={`Move ${track.title} down`}
                      className="adm-icon-btn"
                    >
                      <ArrowDown size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(track)}
                      className="adm-btn adm-btn-sm"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(track)}
                      aria-label={`Delete ${track.title}`}
                      className="adm-icon-btn"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Quick upload strip */}
                <div className="border-t border-[var(--adm-line)] pt-3 flex flex-wrap items-center gap-2">
                  <label className="adm-btn adm-btn-ink adm-btn-sm cursor-pointer">
                    <Upload size={13} />
                    <span>
                      {isUploadingAudio
                        ? `Uploading MP3 ${pct}%`
                        : track.audioUrl
                          ? 'Replace MP3'
                          : 'Upload MP3'}
                    </span>
                    <input
                      type="file"
                      accept=".mp3,audio/mpeg"
                      disabled={isUploadingAudio}
                      onChange={(e) => {
                        void handleAudioUpload(track, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>

                  <label className="adm-btn adm-btn-sm cursor-pointer">
                    <span>
                      {uploadingThumbId === track._id
                        ? 'Uploading...'
                        : track.thumbnailUrl
                          ? 'Replace Cover'
                          : 'Upload Cover'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingThumbId === track._id}
                      onChange={(e) => {
                        void handleThumbUpload(track, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>

                  {isUploadingAudio && (
                    <div className="adm-progress w-full mt-1">
                      <span style={{ transform: `scaleX(${pct / 100})` }} />
                    </div>
                  )}
                </div>
              </Pane>
            );
          })}
        </div>
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        eyebrow="WORK MUSIC TRACK"
        title={editingTrack ? `Edit: ${editingTrack.title}` : 'New Track'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="adm-btn adm-btn-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="track-form"
              disabled={saveMutation.isPending}
              className="adm-btn adm-btn-ink adm-btn-sm"
            >
              {saveMutation.isPending ? 'Saving...' : 'Save Track'}
            </button>
          </>
        }
      >
        <form id="track-form" onSubmit={handleSubmit} className="grid gap-4">
          <Field label="Title *">
            <input
              type="text"
              required
              maxLength={140}
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Midnight Compile"
              className="adm-input"
            />
          </Field>

          <Field label="Band *">
            <input
              type="text"
              required
              maxLength={140}
              value={form.artist}
              onChange={(e) => setForm((f) => ({ ...f, artist: e.target.value }))}
              placeholder="e.g. Neon Static"
              className="adm-input"
            />
          </Field>

          <div className="adm-dropzone p-4 grid gap-2">
            <span className="adm-muted text-[12.5px] font-semibold">
              Thumbnail (JPG/PNG/WebP, max 2 MB)
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setPendingThumb(e.target.files?.[0] ?? null)}
              className="text-xs"
            />
            {pendingThumb ? (
              <span className="adm-mono adm-faint text-[11px]">
                Selected: {pendingThumb.name} ({formatFileSize(pendingThumb.size)})
              </span>
            ) : editingTrack?.thumbnailUrl ? (
              <img
                src={editingTrack.thumbnailUrl}
                alt="Current cover"
                className="w-20 h-20 rounded-[10px] object-cover grayscale border border-[var(--adm-line)]"
              />
            ) : null}
          </div>

          <div className="adm-dropzone p-4 grid gap-2">
            <span className="adm-muted text-[12.5px] font-semibold">
              Audio (.mp3, max 15 MB)
            </span>
            <input
              type="file"
              accept=".mp3,audio/mpeg"
              onChange={(e) => setPendingAudio(e.target.files?.[0] ?? null)}
              className="text-xs"
            />
            {pendingAudio ? (
              <span className="adm-mono adm-faint text-[11px]">
                Selected: {pendingAudio.name} ({formatFileSize(pendingAudio.size)})
              </span>
            ) : editingTrack?.audioUrl ? (
              <span className="adm-mono adm-faint text-[11px]">
                Current MP3: {formatFileSize(editingTrack.audioSize)}
              </span>
            ) : (
              <span className="adm-mono adm-faint text-[11px]">No audio yet</span>
            )}
          </div>

          <label className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[13.5px] font-semibold">Published on About</span>
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
              className="adm-switch"
            />
          </label>
        </form>
      </Sheet>

      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Track?"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}" and remove its MP3 and thumbnail files from storage?`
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
