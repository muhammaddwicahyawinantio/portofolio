import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import StringTieFooter, {
  type ContactLink,
  type SocialIconKind,
} from '../components/ui/string-tie-footer.jsx';
import { FALLBACK_PROFILE, useLandingProfile } from '../features/landing/api.js';
import { getLocalized } from '../lib/i18n.js';

  const DWI_SIGNATURE_PATHS = [
  'M92 78 L124 14 L148 110 C138 106 126 102 118 96 C132 82 162 66 200 62',
  'M148 106 C152 94 159 94 160 105 C161 95 168 94 170 104 C172 95 178 96 180 105 C182 99 188 101 190 105',
  'M116 124 L236 74',
];

export function Footer() {
  const { pathname } = useLocation();
  const { t, i18n } = useTranslation();
  const isAboutPage = pathname === '/about' || pathname.startsWith('/about/');
  const profileQuery = useLandingProfile();
  const profile = profileQuery.data || FALLBACK_PROFILE;

  const contactEmail = profile.email || 'hello@dwiscript.my.id';
  const fullName = profile.fullName || 'M. Dwi Cahya Winantio';
  const location = profile.location || 'Banjarmasin, Indonesia';
  const availability = getLocalized(profile.availabilityLabel, i18n.language) || t('footer.availabilityFallback');
  const noteText =
    getLocalized(profile.subheadline, i18n.language) ||
    t('footer.noteFallback');

  const resolveIcon = (soc: { label: string; url: string; icon?: string }): SocialIconKind => {
    const rawIcon = (soc.icon || '').toLowerCase().trim();
    if (
      rawIcon === 'email' ||
      rawIcon === 'whatsapp' ||
      rawIcon === 'github' ||
      rawIcon === 'linkedin' ||
      rawIcon === 'instagram' ||
      rawIcon === 'x' ||
      rawIcon === 'youtube' ||
      rawIcon === 'tiktok' ||
      rawIcon === 'globe'
    ) {
      return rawIcon;
    }
    const key = `${soc.label} ${soc.url}`;
    if (/^mailto:/i.test(soc.url) || /\b(email|mail)\b/i.test(key)) return 'email';
    if (/whatsapp|wa\.me/i.test(key)) return 'whatsapp';
    if (/github/i.test(key)) return 'github';
    if (/linkedin/i.test(key)) return 'linkedin';
    if (/instagram/i.test(key)) return 'instagram';
    if (/\b(x|twitter)\b|x\.com|twitter\.com/i.test(key)) return 'x';
    if (/youtube|youtu\.be/i.test(key)) return 'youtube';
    if (/tiktok/i.test(key)) return 'tiktok';
    return 'globe';
  };

  const socialLinks: ContactLink[] = (profile.socials || [])
    .filter((soc) => soc.label && soc.url)
    .map((soc) => ({
      label: soc.label,
      href: soc.url,
      icon: resolveIcon(soc),
    }));

  const hasEmailInSocials = socialLinks.some((l) => l.icon === 'email');
  const links: ContactLink[] = [
    ...(!hasEmailInSocials && contactEmail
      ? [{ label: 'Email', href: `mailto:${contactEmail}`, icon: 'email' as const }]
      : []),
    ...socialLinks,
  ];

  return (
    <StringTieFooter
      showSilk={!isAboutPage}
      height="clamp(360px, 48svh, 480px)"
      meta={[t('footer.portfolio'), '2026', location]}
      title={t('footer.title')}
      titleAccent={t('footer.titleAccent')}
      tapes={[t('footer.tapeTop'), t('footer.tapeBottom')]}
      email={contactEmail}
      links={links}
      regards={t('footer.regards')}
      signature={DWI_SIGNATURE_PATHS}
      signatureText={fullName}
      signatureLabel={`${t('footer.signedPrefix')} ${fullName}`}
      note={{
        kicker: availability,
        text: noteText,
        cta: t('footer.cta'),
        ctaHref: '/contact?tab=booking',
      }}
      paper="#FAFAFA"
      ink="#0A0A0A"
      bodyInk="#FAFAFA"
      accent="#262626"
      cord="#8A8A8A"
    />
  );
}
