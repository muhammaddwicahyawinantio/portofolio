import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../api.js';
import { Button } from '../../../components/ui/Button.jsx';
import { LocalizedField } from '../components/LocalizedField.jsx';
import { normalizeBilingual } from '../../../lib/i18n.js';
import { resolveApiUrl } from '../../../lib/absolutize.js';
import { useToast } from '../components/toastContext.js';

const SOCIAL_ICON_OPTIONS = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'github', label: 'GitHub' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'email', label: 'Email' },
  { value: 'x', label: 'X / Twitter' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'globe', label: 'Website / Other' },
];

function ProfileImageField({
  label,
  previewUrl,
  alt,
  mediaId,
  uploading,
  uploadLabel,
  removeLabel,
  onFileChange,
  onRemove,
}: {
  label: string;
  previewUrl: string;
  alt: string;
  mediaId: string | null;
  uploading: boolean;
  uploadLabel: string;
  removeLabel: string;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 border-t border-line pt-4">
      <span className="type-mono-sm uppercase text-gray-700">{label}</span>
      <div className="flex flex-wrap items-center gap-4">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={alt}
            className="h-24 w-20 object-cover border border-line rounded bg-bg"
          />
        ) : (
          <div className="h-24 w-20 border border-dashed border-line rounded bg-bg flex items-center justify-center type-mono-sm text-gray-500">
            NONE
          </div>
        )}
        <div className="flex flex-col gap-2">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-line bg-bg text-xs font-medium text-ink cursor-pointer hover:bg-ink hover:text-bg transition-colors">
            <span>{uploading ? 'Uploading...' : uploadLabel}</span>
            <input
              type="file"
              accept="image/*"
              disabled={uploading}
              onChange={onFileChange}
              className="sr-only"
            />
          </label>
          {mediaId && (
            <button
              type="button"
              onClick={onRemove}
              className="text-left type-mono-sm uppercase text-gray-700 hover:text-ink underline"
            >
              {removeLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileSettingsForm({
  initial,
  onSave,
  isPending,
}: {
  initial: any;
  onSave: (payload: Record<string, unknown>) => void;
  isPending: boolean;
}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [uploadingField, setUploadingField] = useState<
    | null
    | 'heroImageMediaId'
    | 'avatarMediaId'
    | 'aboutBackImageMediaId'
    | 'setupImageMediaId'
    | 'cv'
  >(null);
  const [heroPreviewUrl, setHeroPreviewUrl] = useState(initial?.heroImage?.url || '');
  const [aboutFrontPreviewUrl, setAboutFrontPreviewUrl] = useState(initial?.avatar?.url || '');
  const [aboutBackPreviewUrl, setAboutBackPreviewUrl] = useState(
    initial?.aboutBackImage?.url || ''
  );
  const [setupPreviewUrl, setSetupPreviewUrl] = useState(initial?.setupImage?.url || '');
  const [cvUrl, setCvUrl] = useState<string>(initial?.cvUrl || '');
  const [cvFileName, setCvFileName] = useState<string>(initial?.cvFileName || '');
  const initialBio = initial?.bioParagraphs;
  const bioEn = Array.isArray(initialBio)
    ? initialBio
    : Array.isArray(initialBio?.en)
      ? initialBio.en
      : [];
  const bioId = !Array.isArray(initialBio) && Array.isArray(initialBio?.id) ? initialBio.id : [];

  const [form, setForm] = useState({
    fullName: initial?.fullName || 'M. Dwi Cahya Winantio',
    headline: normalizeBilingual(initial?.headline || 'Full Stack Developer'),
    subheadline: normalizeBilingual(initial?.subheadline),
    bioShort: normalizeBilingual(initial?.bioShort),
    bioParagraphsText: {
      en: bioEn.join('\n\n'),
      id: bioId.join('\n\n'),
    },
    location: initial?.location || 'Banjarmasin, ID',
    timezone: initial?.timezone || 'Asia/Makassar',
    openForWork: initial?.openForWork ?? true,
    idEnabled: initial?.idEnabled ?? true,
    availabilityLabel: normalizeBilingual(initial?.availabilityLabel || 'Available for freelance'),
    email: initial?.email || 'hello@dwiscript.my.id',
    avatarMediaId: initial?.avatarMediaId || null,
    heroImageMediaId: initial?.heroImageMediaId || null,
    aboutBackImageMediaId: initial?.aboutBackImageMediaId || null,
    setupImageMediaId: initial?.setupImageMediaId || null,
    setupDevicesText: (initial?.setupDevices || []).join('\n'),
    socials: initial?.socials || [],
  });

  const toggleIdMutation = useMutation({
    mutationFn: (nextEnabled: boolean) => adminApi.setIndonesianEnabled(nextEnabled),
    onSuccess: (_res, nextEnabled) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'profile'] });
      queryClient.invalidateQueries({ queryKey: ['public', 'profile'] });
      toast.success(
        nextEnabled
          ? 'Indonesian language enabled'
          : 'Indonesian language disabled (EN only)'
      );
    },
    onError: (err: Error, nextEnabled) => {
      setForm((f) => ({ ...f, idEnabled: !nextEnabled }));
      toast.error(err.message || 'Failed to update language setting');
    },
  });

  async function handleImageUpload(
    field: 'heroImageMediaId' | 'avatarMediaId' | 'aboutBackImageMediaId' | 'setupImageMediaId',
    altSuffix: string,
    setPreview: (url: string) => void,
    label: string,
    e: ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const res = await adminApi.uploadMedia(file, `${form.fullName} ${altSuffix}`);
      const media = res.data;
      setForm((f) => ({ ...f, [field]: media._id }));
      setPreview(media.url);
      toast.success(`${label} uploaded — click Save profile to apply`);
    } catch (err: any) {
      toast.error(err?.message || 'Upload failed');
    } finally {
      setUploadingField(null);
    }
  }

  async function handleCvUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField('cv');
    try {
      const res = await adminApi.uploadProfileCv(file);
      setCvUrl(res.data?.cvUrl || '');
      setCvFileName(res.data?.cvFileName || file.name);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'profile'] });
      await queryClient.invalidateQueries({ queryKey: ['public', 'profile'] });
      toast.success('CV PDF uploaded');
    } catch (err: any) {
      toast.error(err?.message || 'CV upload failed');
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  }

  async function handleCvRemove() {
    setUploadingField('cv');
    try {
      await adminApi.deleteProfileCv();
      setCvUrl('');
      setCvFileName('');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'profile'] });
      await queryClient.invalidateQueries({ queryKey: ['public', 'profile'] });
      toast.success('CV removed');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to remove CV');
    } finally {
      setUploadingField(null);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const splitParagraphs = (text: string) =>
      text
        .split(/\n{2,}/)
        .map((p: string) => p.trim())
        .filter(Boolean);
    const bioParagraphs = {
      en: splitParagraphs(form.bioParagraphsText.en),
      id: splitParagraphs(form.bioParagraphsText.id),
    };
    const setupDevices = form.setupDevicesText
      .split(/\n+/)
      .map((line: string) => line.trim())
      .filter(Boolean);

    const cleanedSocials = (form.socials || [])
      .map((s: any) => ({
        label: String(s?.label || '').trim(),
        url: String(s?.url || '').trim(),
        icon: String(s?.icon || '').trim(),
      }))
      .filter((s: { label: string; url: string }) => s.label && s.url);

    onSave({
      fullName: form.fullName,
      headline: form.headline,
      subheadline: form.subheadline,
      bioShort: form.bioShort,
      bioParagraphs,
      location: form.location,
      timezone: form.timezone,
      openForWork: Boolean(form.openForWork),
      idEnabled: Boolean(form.idEnabled),
      availabilityLabel: form.availabilityLabel,
      email: form.email,
      avatarMediaId: form.avatarMediaId || null,
      heroImageMediaId: form.heroImageMediaId || null,
      aboutBackImageMediaId: form.aboutBackImageMediaId || null,
      setupImageMediaId: form.setupImageMediaId || null,
      setupDevices,
      cvUrl,
      cvFileName,
      socials: cleanedSocials,
    });
  }

  function addSocial() {
    setForm((f) => ({
      ...f,
      socials: [...(f.socials || []), { label: '', url: '', icon: 'github' }],
    }));
  }

  function updateSocial(index: number, patch: Partial<{ label: string; url: string; icon: string }>) {
    setForm((f) => ({
      ...f,
      socials: (f.socials || []).map((item: any, idx: number) =>
        idx === index ? { ...item, ...patch } : item
      ),
    }));
  }

  function moveSocial(from: number, to: number) {
    setForm((f) => {
      const list = [...(f.socials || [])];
      if (to < 0 || to >= list.length) return f;
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      return { ...f, socials: list };
    });
  }

  function removeSocial(index: number) {
    setForm((f) => ({
      ...f,
      socials: (f.socials || []).filter((_: any, idx: number) => idx !== index),
    }));
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
    >
      <div className="xl:col-span-7 flex flex-col gap-6">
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
          <LocalizedField
            label="HEADLINE"
            required
            value={form.headline}
            onChange={(next) => setForm((f) => ({ ...f, headline: next }))}
          />
        </div>

        <LocalizedField
          label="SUBHEADLINE"
          value={form.subheadline}
          onChange={(next) => setForm((f) => ({ ...f, subheadline: next }))}
        />

        <LocalizedField
          label="BIOGRAPHY PARAGRAPHS (SEPARATE WITH BLANK LINE)"
          multiline
          rows={6}
          value={form.bioParagraphsText}
          onChange={(next) => setForm((f) => ({ ...f, bioParagraphsText: next }))}
        />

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
          <LocalizedField
            label="AVAILABILITY LABEL"
            value={form.availabilityLabel}
            onChange={(next) => setForm((f) => ({ ...f, availabilityLabel: next }))}
          />
        </div>

        <div className="flex flex-col gap-1 border-t border-line pt-4">
          <label htmlFor="pf-setup-devices" className="type-mono-sm uppercase text-gray-700">
            MY DEVICE SETUP LIST (ONE ITEM PER LINE)
          </label>
          <textarea
            id="pf-setup-devices"
            rows={4}
            placeholder={'MacBook Pro 14" M3\nKeychron Q1 Pro\nLogitech MX Master 3S\nLG UltraFine 27" 4K'}
            value={form.setupDevicesText}
            onChange={(e) => setForm((f) => ({ ...f, setupDevicesText: e.target.value }))}
            className="bg-bg border border-line rounded px-3 py-2 text-sm text-ink"
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <span className="type-mono-sm uppercase text-ink">
                SOCIAL LINKS &amp; FOOTER ICONS
              </span>
              <span className="text-xs text-gray-500">
                Tampil otomatis di Footer &amp; halaman About. Jangan lupa klik &ldquo;Save profile&rdquo; setelah mengubah.
              </span>
            </div>
            <button
              type="button"
              onClick={addSocial}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-line bg-bg text-xs font-medium text-ink hover:bg-ink hover:text-bg hover:border-ink transition-colors"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Social</span>
            </button>
          </div>

          {(form.socials || []).length === 0 ? (
            <div className="border border-dashed border-line rounded p-4 text-center type-mono-sm text-xs text-gray-500">
              NO SOCIAL LINKS YET — CLICK &ldquo;ADD SOCIAL&rdquo;
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {(form.socials || []).map((soc: any, idx: number) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-[140px_1fr_1.4fr_auto] gap-2 items-center border border-line rounded p-2.5 bg-bg"
                >
                  <select
                    aria-label={`Social icon ${idx + 1}`}
                    value={soc.icon || 'globe'}
                    onChange={(e) => updateSocial(idx, { icon: e.target.value })}
                    className="bg-surface border border-line rounded px-2.5 py-2 text-xs text-ink focus:border-ink"
                  >
                    {SOCIAL_ICON_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    aria-label={`Social label ${idx + 1}`}
                    placeholder="Label (e.g. GitHub)"
                    value={soc.label || ''}
                    onChange={(e) => updateSocial(idx, { label: e.target.value })}
                    className="bg-surface border border-line rounded px-2.5 py-2 text-xs text-ink focus:border-ink"
                  />
                  <input
                    type="url"
                    aria-label={`Social URL ${idx + 1}`}
                    placeholder="https://..."
                    value={soc.url || ''}
                    onChange={(e) => updateSocial(idx, { url: e.target.value })}
                    className="bg-surface border border-line rounded px-2.5 py-2 text-xs font-mono text-ink focus:border-ink"
                  />
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      aria-label={`Move social ${idx + 1} up`}
                      disabled={idx === 0}
                      onClick={() => moveSocial(idx, idx - 1)}
                      className="p-1.5 rounded border border-line bg-surface text-ink disabled:opacity-35 hover:border-ink"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move social ${idx + 1} down`}
                      disabled={idx === (form.socials || []).length - 1}
                      onClick={() => moveSocial(idx, idx + 1)}
                      className="p-1.5 rounded border border-line bg-surface text-ink disabled:opacity-35 hover:border-ink"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete social ${idx + 1}`}
                      onClick={() => removeSocial(idx)}
                      className="p-1.5 rounded border border-line bg-surface text-ink hover:bg-ink hover:text-bg hover:border-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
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
      </div>

      <div className="xl:col-span-5 flex flex-col gap-6 xl:sticky xl:top-24">
        <section className="bg-surface border border-line rounded p-gutter-md flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border border-line rounded p-3.5 bg-bg">
          <div className="flex flex-col gap-0.5">
            <span className="type-mono-sm uppercase text-ink">INDONESIAN LANGUAGE (EN | ID)</span>
            <span className="text-xs text-gray-700">
              Nonaktifkan untuk menyembunyikan tombol bahasa di Navbar &amp; floating mobile serta mengunci situs ke English.
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={form.idEnabled}
            aria-label="Toggle Indonesian language"
            disabled={toggleIdMutation.isPending}
            onClick={() => {
              const nextEnabled = !form.idEnabled;
              setForm((f) => ({ ...f, idEnabled: nextEnabled }));
              toggleIdMutation.mutate(nextEnabled);
            }}
            className={`px-3.5 py-1.5 rounded-full border type-mono-sm text-xs uppercase transition-colors disabled:opacity-50 ${
              form.idEnabled
                ? 'bg-ink text-bg border-ink'
                : 'bg-surface text-gray-700 border-line hover:border-ink'
            }`}
          >
            {toggleIdMutation.isPending ? 'SAVING...' : form.idEnabled ? 'ACTIVE' : 'DISABLED'}
          </button>
        </div>

        <ProfileImageField
          label="HERO PORTRAIT IMAGE"
          previewUrl={heroPreviewUrl}
          alt="Hero portrait preview"
          mediaId={form.heroImageMediaId}
          uploading={uploadingField === 'heroImageMediaId'}
          uploadLabel="Upload Hero Image"
          removeLabel="Remove hero image"
          onFileChange={(e) =>
            handleImageUpload(
              'heroImageMediaId',
              'hero portrait',
              setHeroPreviewUrl,
              'Hero image',
              e
            )
          }
          onRemove={() => {
            setForm((f) => ({ ...f, heroImageMediaId: null }));
            setHeroPreviewUrl('');
          }}
        />

        <ProfileImageField
          label="ABOUT FLIPCARD — FRONT IMAGE"
          previewUrl={aboutFrontPreviewUrl}
          alt="About card front preview"
          mediaId={form.avatarMediaId}
          uploading={uploadingField === 'avatarMediaId'}
          uploadLabel="Upload Front Image"
          removeLabel="Remove front image"
          onFileChange={(e) =>
            handleImageUpload(
              'avatarMediaId',
              'about front portrait',
              setAboutFrontPreviewUrl,
              'About front image',
              e
            )
          }
          onRemove={() => {
            setForm((f) => ({ ...f, avatarMediaId: null }));
            setAboutFrontPreviewUrl('');
          }}
        />

        <ProfileImageField
          label="ABOUT FLIPCARD — BACK IMAGE"
          previewUrl={aboutBackPreviewUrl}
          alt="About card back preview"
          mediaId={form.aboutBackImageMediaId}
          uploading={uploadingField === 'aboutBackImageMediaId'}
          uploadLabel="Upload Back Image"
          removeLabel="Remove back image"
          onFileChange={(e) =>
            handleImageUpload(
              'aboutBackImageMediaId',
              'about back portrait',
              setAboutBackPreviewUrl,
              'About back image',
              e
            )
          }
          onRemove={() => {
            setForm((f) => ({ ...f, aboutBackImageMediaId: null }));
            setAboutBackPreviewUrl('');
          }}
        />

        <ProfileImageField
          label="CODING SETUP — WORKSPACE PHOTO"
          previewUrl={setupPreviewUrl}
          alt="Coding setup workspace preview"
          mediaId={form.setupImageMediaId}
          uploading={uploadingField === 'setupImageMediaId'}
          uploadLabel="Upload Setup Photo"
          removeLabel="Remove setup photo"
          onFileChange={(e) =>
            handleImageUpload(
              'setupImageMediaId',
              'coding setup workspace',
              setSetupPreviewUrl,
              'Coding setup photo',
              e
            )
          }
          onRemove={() => {
            setForm((f) => ({ ...f, setupImageMediaId: null }));
            setSetupPreviewUrl('');
          }}
        />

        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <span className="type-mono-sm uppercase text-gray-700">CV / RESUME (PDF)</span>
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-h-10 px-3 py-2 border border-line rounded bg-bg flex items-center gap-2 text-xs text-ink">
              {cvUrl ? (
                <a
                  href={resolveApiUrl(cvUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono underline hover:opacity-75"
                >
                  {cvFileName || cvUrl}
                </a>
              ) : (
                <span className="type-mono-sm text-gray-500">NO CV UPLOADED</span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-line bg-bg text-xs font-medium text-ink cursor-pointer hover:bg-ink hover:text-bg transition-colors">
                <span>{uploadingField === 'cv' ? 'Uploading...' : 'Upload CV (.pdf)'}</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={uploadingField === 'cv'}
                  onChange={handleCvUpload}
                  className="sr-only"
                />
              </label>
              {cvUrl && (
                <button
                  type="button"
                  disabled={uploadingField === 'cv'}
                  onClick={handleCvRemove}
                  className="type-mono-sm uppercase text-gray-700 hover:text-ink underline"
                >
                  Remove CV
                </button>
              )}
            </div>
          </div>
          <span className="text-xs text-gray-500">
            Maksimal 10 MB (.pdf). Saat tombol &ldquo;Lihat CV&rdquo; diklik, pengunjung diarahkan ke{' '}
            <code>{cvUrl || '/namafile.pdf'}</code>.
          </span>
        </div>
        </section>

        <div className="flex items-center justify-end">
          <Button type="submit" disabled={isPending} className="w-full xl:w-auto">
            {isPending ? 'Saving...' : 'Save profile'}
          </Button>
        </div>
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
      {query.isLoading ? (
        <span className="type-mono-sm text-gray-500">LOADING...</span>
      ) : (
        <ProfileSettingsForm
          key={query.data ? 'loaded' : 'init'}
          initial={query.data}
          onSave={(payload: Record<string, unknown>) => saveMutation.mutate(payload)}
          isPending={saveMutation.isPending}
        />
      )}
    </div>
  );
}
