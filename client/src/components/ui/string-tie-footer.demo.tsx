import StringTieFooter from '@/components/ui/string-tie-footer';

export default function StringTieFooterDemo() {
  return (
    <div className="w-full bg-bg text-ink">
      <StringTieFooter
        meta={['Portfolio', '2026', 'Banjarmasin, ID']}
        tapes={['Looking Forward to', 'Connect with You!']}
        email="hello@dwiscript.my.id"
        signatureText="M. Dwi Cahya"
        note={{
          kicker: 'Available for work',
          text: 'Got a project, a role or just a hello? My inbox is open — I answer every letter.',
          cta: 'Book a call',
          ctaHref: '/contact?tab=booking',
        }}
        height="100svh"
      />
    </div>
  );
}
