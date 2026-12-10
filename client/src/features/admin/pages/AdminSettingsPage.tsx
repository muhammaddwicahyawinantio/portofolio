import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api.js';
import { Button } from '../../../components/ui/Button.jsx';
import { useToast } from '../components/toastContext.js';

function ProfileSettingsForm({
  initial,
  onSave,
  isPending,
}: {
  initial: any;
  onSave: (payload: Record<string, unknown>) => void;
  isPending: boolean;
}) {
  const toast = useToast();
  const [uploadingHero, setUploadingHero] = useState(false);
  const [heroPreviewUrl, setHeroPreviewUrl] = useState(initial?.heroImage?.url || '');
  const [form, setForm] = useState({
    fullName: initial?.fullName || 'M. Dwi Cahya Winantio',
    headline: initial?.headline || 'Full Stack Developer',
    subheadline: initial?.subheadline || '',
    bioShort: initial?.bioShort || '',
    bioParagraphsText: (initial?.bioParagraphs || []).join('\n\n'),
    location: initial?.location || 'Banjarmasin, ID',
    timezone: initial?.timezone || 'Asia/Makassar',
    openForWork: initial?.openForWork ?? true,
    availabilityLabel: initial?.availabilityLabel || 'Available for freelance',
    email: initial?.email || 'hello@dwiscript.my.id',
    avatarMediaId: initial?.avatarMediaId || null,
    heroImageMediaId: initial?.heroImageMediaId || null,
    socials: initial?.socials || [],
  });

  async function handleHeroFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    try {
      const res = await adminApi.uploadMedia(file, `${form.fullName} hero portrait`);
      const media = res.data;
      setForm((f) => ({ ...f, heroImageMediaId: media._id }));
      setHeroPreviewUrl(media.url);
      toast.success('Hero image uploaded — click Save profile to apply');
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploadingHero(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const bioParagraphs = form.bioParagraphsText
      .split(/\n{2,}/)
      .map((p: string) => p.trim())
      .filter(Boolean);

    onSave({
      fullName: form.fullName,
      headline: form.headline,
      subheadline: form.subheadline,
      bioShort: form.bioShort,
      bioParagraphs,
      location: form.location,
      timezone: form.timezone,
      openForWork: Boolean(form.openForWork),
      availabilityLabel: form.availabilityLabel,
      email: form.email,
      avatarMediaId: form.avatarMediaId || null,
      heroImageMediaId: form.heroImageMediaId || null,
      socials: form.socials,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md max-w-3xl">
      <section className="bg-surface border border-line rounded p-gutter-md flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="pf-name" className="type-mono-sm uppercase text-gray-700">
              FULL NAME
            </label>
            <input
              id="pf-name"
              required
              value={form.fullName}
              onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              className="bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="pf-headline" className="type-mono-sm uppercase text-gray-700">
              HEADLINE
            </label>
            <input
              id="pf-headline"
              required
              value={form.headline}
              onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
              className="bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="pf-sub" className="type-mono-sm uppercase text-gray-700">
            SUBHEADLINE
          </label>
          <input
            id="pf-sub"
            value={form.subheadline}
            onChange={(e) => setForm((f) => ({ ...f, subheadline: e.target.value }))}
            className="bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="pf-bio" className="type-mono-sm uppercase text-gray-700">
            BIOGRAPHY PARAGRAPHS (SEPARATE WITH BLANK LINE)
          </label>
          <textarea
            id="pf-bio"
            rows={6}
            value={form.bioParagraphsText}
            onChange={(e) => setForm((f) => ({ ...f, bioParagraphsText: e.target.value }))}
            className="bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="pf-loc" className="type-mono-sm uppercase text-gray-700">
              LOCATION
            </label>
            <input
              id="pf-loc"
              required
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              className="bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="pf-email" className="type-mono-sm uppercase text-gray-700">
              PUBLIC EMAIL
            </label>
            <input
              id="pf-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="pf-avail" className="type-mono-sm uppercase text-gray-700">
              AVAILABILITY LABEL
            </label>
            <input
              id="pf-avail"
              value={form.availabilityLabel}
              onChange={(e) => setForm((f) => ({ ...f, availabilityLabel: e.target.value }))}
              className="bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <span className="type-mono-sm uppercase text-gray-700">HERO PORTRAIT IMAGE</span>
          <div className="flex flex-wrap items-center gap-4">
            {heroPreviewUrl ? (
              <img
                src={heroPreviewUrl}
                alt="Hero portrait preview"
                className="h-24 w-20 object-cover border border-line rounded bg-bg"
              />
            ) : (
              <div className="h-24 w-20 border border-dashed border-line rounded bg-bg flex items-center justify-center type-mono-sm text-gray-500">
                NONE
              </div>
            )}
            <div className="flex flex-col gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-line bg-bg text-xs font-medium text-ink cursor-pointer hover:bg-ink hover:text-bg transition-colors">
                <span>{uploadingHero ? 'Uploading...' : 'Upload Hero Image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingHero}
                  onChange={handleHeroFileChange}
                  className="sr-only"
                />
              </label>
              {form.heroImageMediaId && (
                <button
                  type="button"
                  onClick={() => {
                    setForm((f) => ({ ...f, heroImageMediaId: null }));
                    setHeroPreviewUrl('');
                  }}
                  className="text-left type-mono-sm uppercase text-gray-700 hover:text-ink underline"
                >
                  Remove hero image
                </button>
              )}
            </div>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer pt-2">
          <input
            type="checkbox"
            checked={form.openForWork}
            onChange={(e) => setForm((f) => ({ ...f, openForWork: e.target.checked }))}
            className="w-4 h-4 accent-ink"
          />
          <span>Open for work / freelance</span>
        </label>
      </section>

      <div>
        <Button type="submit" disabled={isPending}>
          {isPending ? 'Saving...' : 'Save profile'}
        </Button>
      </div>
    </form>
  );
}

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const toast = useToast();

  const query = useQuery({
    queryKey: ['admin', 'profile'],
    queryFn: async () => (await adminApi.getProfile()).data,
    retry: false,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) => adminApi.putProfile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'profile'] });
      queryClient.invalidateQueries({ queryKey: ['public', 'profile'] });
      toast.success('Profile settings saved');
    },
    onError: (err: Error) => toast.error(err.message || 'Save failed'),
  });

  return (
    <div className="flex flex-col gap-gutter-md">
      <h1 className="type-headline-lg text-ink">Profile &amp; Settings</h1>
      {query.isLoading ? (
        <span className="type-mono-sm text-gray-500">LOADING...</span>
      ) : (
        <ProfileSettingsForm
          key={query.data?.updatedAt || 'init'}
          initial={query.data}
          onSave={(payload: Record<string, unknown>) => saveMutation.mutate(payload)}
          isPending={saveMutation.isPending}
        />
      )}
    </div>
  );
}
