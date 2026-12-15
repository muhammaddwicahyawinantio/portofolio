export interface ChatActionLink {
  key: string;
  label: string;
  href: string;
  external: boolean;
  isMail?: boolean;
}

const TRAILING_PUNCT_RE = /[.,;:!?)*\]'"`]+$/;

function labelForExternalUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host.includes('wa.me') || host.includes('whatsapp.com')) return 'WhatsApp';
    if (host.includes('github.com')) return 'GitHub';
    if (host.includes('linkedin.com')) return 'LinkedIn';
    if (host.includes('instagram.com')) return 'Instagram';
    if (host === 'x.com' || host.includes('twitter.com')) return 'X / Twitter';
    if (host.includes('youtube.com') || host === 'youtu.be') return 'YouTube';
    if (host.includes('tiktok.com')) return 'TikTok';
    return host;
  } catch {
    return 'Open Link';
  }
}

function labelForInternalRoute(route: string): string {
  if (route.startsWith('/contact')) return 'Contact / Book Call';
  if (route === '/works') return 'View Works';
  if (route.startsWith('/works/')) return 'View Project';
  if (route === '/about') return 'About Dwi';
  if (route === '/3d') return '3D Showcase';
  if (route === '/game') return 'Interactive Games';
  return route;
}

export function extractChatActionLinks(text: string): ChatActionLink[] {
  if (!text) return [];
  const results: ChatActionLink[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: ChatActionLink) => {
    if (seen.has(item.href)) return;
    seen.add(item.href);
    results.push(item);
  };

  // 1. External URLs
  const urlMatches = text.match(/https?:\/\/[^\s<>"')\]`*]+/gi) ?? [];
  for (const raw of urlMatches) {
    const href = raw.replace(TRAILING_PUNCT_RE, '');
    if (!href) continue;
    pushUnique({
      key: `url-${href}`,
      label: labelForExternalUrl(href),
      href,
      external: true,
    });
  }

  // 2. Email addresses
  const emailMatches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [];
  for (const email of emailMatches) {
    const href = `mailto:${email}`;
    pushUnique({
      key: `mail-${email}`,
      label: email,
      href,
      external: true,
      isMail: true,
    });
  }

  // 3. Indonesian phone / WhatsApp numbers (+62... or 08...)
  const phoneMatches = text.match(/(?:\+62|62|0)8[\d\s-]{7,14}\d/g) ?? [];
  for (const rawPhone of phoneMatches) {
    const digits = rawPhone.replace(/\D/g, '');
    const waDigits = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
    if (waDigits.length < 10 || waDigits.length > 15) continue;
    const href = `https://wa.me/${waDigits}`;
    pushUnique({
      key: `wa-${waDigits}`,
      label: 'WhatsApp',
      href,
      external: true,
    });
  }

  // 4. Internal portfolio routes (ignore paths inside URLs)
  const textWithoutUrls = text.replace(/https?:\/\/[^\s]+/gi, ' ');
  const routeRegex = /(?:^|[\s(*`'"[])(\/(?:works(?:\/[a-z0-9-]+)?|about|contact(?:\?tab=booking)?|3d|game))\b/gi;
  let match: RegExpExecArray | null;
  while ((match = routeRegex.exec(textWithoutUrls)) !== null) {
    const route = match[1];
    if (!route) continue;
    pushUnique({
      key: `route-${route}`,
      label: labelForInternalRoute(route),
      href: route,
      external: false,
    });
  }

  return results.slice(0, 4);
}
