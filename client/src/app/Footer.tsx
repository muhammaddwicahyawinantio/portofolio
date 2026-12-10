import StringTieFooter from '../components/ui/string-tie-footer.jsx';
import { FALLBACK_PROFILE, useLandingProfile } from '../features/landing/api.js';

export function Footer() {
  const profileQuery = useLandingProfile();
  const profile = profileQuery.data || FALLBACK_PROFILE;

  const contactEmail = profile.email || 'hello@dwiscript.my.id';
  const fullName = profile.fullName || 'M. Dwi Cahya Winantio';
  const location = profile.location || 'Banjarmasin, ID';
  const availability = profile.availabilityLabel || 'Available for work';
  const noteText =
    profile.subheadline ||
    'Got a project, a role or just a hello? My inbox is open — I answer every letter.';

  const links =
    profile.socials && profile.socials.length > 0
      ? profile.socials.map((soc) => ({ label: soc.label, href: soc.url }))
      : [
          { label: 'Works', href: '/works' },
          { label: 'About', href: '/about' },
          { label: 'Creative Game', href: '/creative/game' },
          { label: 'Creative 3D', href: '/creative/3d' },
          { label: 'Contact', href: '/contact' },
        ];

  return (
    <StringTieFooter
      meta={['Portfolio', '2026', location]}
      title="Thank"
      titleAccent="You"
      tapes={['Looking Forward to', 'Connect with You!']}
      email={contactEmail}
      links={links}
      regards="Warm Regards,"
      signatureText={fullName}
      signatureLabel={`Signed, ${fullName}`}
      note={{
        kicker: availability,
        text: noteText,
        cta: 'Book a call',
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
