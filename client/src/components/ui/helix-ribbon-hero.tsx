"use client";

import * as React from "react";
import { ArrowUpRight, FileText } from "lucide-react";

/**
 * HelixRibbonHero — a portfolio hero on a flat colour field. The name lands
 * letter by letter beside a small portrait; scrolling pulls the two lines of
 * the name apart while a ribbon of project screenshots, bent around a helix,
 * rises through the screen and spins past. When it has gone, the first six
 * projects drop into a captioned grid.
 *
 * The section pins its stage for "screens" screen heights of scroll. "height"
 * is the stage height and must be a definite length (default 100svh).
 * autoPlay (off by default) runs the scroll story on a loop for an unattended
 * preview; the first wheel, touch, key or scroll hands control back.
 */

export type HelixProject = {
  /** Screenshot, about 3:2. */
  src: string;
  /** Caption under the card in the closing grid. */
  title: string;
};

export interface HelixRibbonHeroProps {
  /** Stage height. Must be a definite length. */
  height?: string;
  /** Screen heights of scroll the story takes. */
  screens?: number;
  /** First line of the headline. */
  greeting?: string;
  /** Second line, set under the first. */
  name?: string;
  portrait?: string;
  portraitAlt?: string;
  /** Up to twelve ride the ribbon; the first six fill the closing grid. */
  projects?: HelixProject[];
  brand?: string;
  brandLogo?: string;
  showNav?: boolean;
  links?: { label: string; href: string }[];
  /** CTA buttons. */
  cta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  cvCta?: { label: string; href: string } | null;
  /** Small label beside the headline. */
  count?: string;
  bio?: string;
  scrollHint?: string;
  /** Field colour. */
  background?: string;
  /** Type colour. */
  foreground?: string;
  autoPlay?: boolean;
  /** Google Fonts stylesheet, or null to bring your own Anton and Inter Tight. */
  fontHref?: string | null;
  /** When true, renders only the opening hero & split-apart scroll exit (omits helix ribbon & closing grid). */
  heroOnly?: boolean;
  /** Optional scale multiplier for headline & portrait (default 1). */
  headlineScale?: number;
  /** Scroll-driven typewriter animation for bio before headline splits apart. */
  typewriterBio?: boolean;
  /** Top-right editorial motto. */
  editorialMotto?: string;
  /** Upper-right editorial subcopy beside the portrait. */
  editorialAside?: string;
  /** Bottom-left editorial index label. */
  sectionIndex?: string;
  className?: string;
}

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Anton&family=Inter+Tight:wght@500;600;700&display=swap";

const DEFAULT_PORTRAIT =
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=640&q=80";

const DEFAULT_PROJECTS: HelixProject[] = [
  {
    src: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80",
    title: "Project 01",
  },
  {
    src: "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=900&q=80",
    title: "Project 02",
  },
  {
    src: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80",
    title: "Project 03",
  },
  {
    src: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80",
    title: "Project 04",
  },
  {
    src: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80",
    title: "Project 05",
  },
  {
    src: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=900&q=80",
    title: "Project 06",
  },
  {
    src: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=80",
    title: "Project 07",
  },
  {
    src: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=80",
    title: "Project 08",
  },
  {
    src: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80",
    title: "Index",
  },
  {
    src: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=900&q=80",
    title: "Journal",
  },
  {
    src: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80",
    title: "Studio",
  },
  {
    src: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80",
    title: "Archive",
  },
];

const DEFAULT_LINKS = [
  { label: "Works", href: "/works" },
  { label: "About", href: "/about" },
  { label: "Creative", href: "/3d" },
  { label: "Contact", href: "/contact" },
];

// #region motion
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** 0 before a, 1 after b, linear between. */
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

/** Scroll windows of the story, 0 to 1 over the pin. */
const PHASE = {
  bio: [0, 0.06],
  split: [0.08, 0.36],
  helix: [0.02, 0.62],
  grid: [0.53, 0.63],
  gridStagger: 0.026,
  gridScroll: [0.8, 1],
  /** reduced motion: fades in place instead */
  calmOut: [0.04, 0.2],
  calmIn: [0.42, 0.58],
};

/** Cards per helix turn, and the turn's rise in card heights. */
const HELIX = { perTurn: 7, slices: 4, pitch: 1.34, tiltZ: -17, tiltX: -9 };

/** Headline lines slide apart: line one right, line two left, by this fraction of the width. */
function headline(p: number) {
  const t = easeInOut(seg(p, PHASE.split[0], PHASE.split[1]));
  return { l1: t, l2: -t, gone: t >= 1 };
}

/** Where the ribbon is: rise 0 = hidden below, 1 = gone above; spin in radians. */
function helix(p: number) {
  const t = seg(p, PHASE.helix[0], PHASE.helix[1]);
  return {
    rise: easeSine(t) * 0.35 + t * 0.65,
    spin: -0.85 * Math.PI + t * 2.1 * Math.PI,
    t,
  };
}

/** Landing progress of grid card i. */
function gridCard(p: number, i: number) {
  const a = PHASE.grid[0] + i * PHASE.gridStagger;
  return easeOut(seg(p, a, a + (PHASE.grid[1] - PHASE.grid[0])));
}

function gridScroll(p: number) {
  return easeInOut(seg(p, PHASE.gridScroll[0], PHASE.gridScroll[1]));
}

/** Autoplay: play forward, hold on the grid, rewind, rest on the hero, repeat. */
const AUTO = { play: 10000, hold: 2400, rewind: 3400, rest: 1600 };
function autoProgress(ms: number) {
  const cycle = AUTO.play + AUTO.hold + AUTO.rewind + AUTO.rest;
  const m = ((ms % cycle) + cycle) % cycle;
  if (m < AUTO.play) return easeSine(m / AUTO.play);
  if (m < AUTO.play + AUTO.hold) return 1;
  if (m < AUTO.play + AUTO.hold + AUTO.rewind) {
    return 1 - easeSine((m - AUTO.play - AUTO.hold) / AUTO.rewind);
  }
  return 0;
}
// #endregion

const CSS = [
  ".hrh-root{position:relative;width:100%;isolation:isolate}",
  ".hrh-root img{max-width:none;display:block;filter:grayscale(100%)}",
  ".hrh-stage{position:sticky;top:0;overflow:hidden;color:var(--hrh-fg);background:var(--hrh-bg);--hrh-g:clamp(16px,2.2vw,32px);font-family:'Inter Tight',ui-sans-serif,system-ui,sans-serif}",
  ".hrh-view{position:absolute;inset:0;perspective-origin:50% 50%}",
  ".hrh-scene{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}",
  ".hrh-screw,.hrh-group{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}",
  ".hrh-slice{position:absolute;left:0;top:0;transform-origin:0 0;background-repeat:no-repeat;backface-visibility:hidden;filter:grayscale(100%)}",
  ".hrh-line{position:absolute;left:0;top:0;white-space:nowrap;font-family:Anton,'Inter Tight',Impact,'Arial Narrow',sans-serif;font-weight:400;line-height:1;letter-spacing:-0.01em;text-transform:uppercase;z-index:2}",
  ".hrh-line-stack{display:flex;flex-direction:column;line-height:0.94}",
  ".hrh-line-eyebrow{font-style:italic;letter-spacing:0.01em}",
  ".hrh-ch{display:inline-block}",
  ".hrh-port{position:absolute;left:0;top:0;overflow:hidden;z-index:1;pointer-events:none;-webkit-mask-image:linear-gradient(to bottom,#000 66%,transparent 100%);mask-image:linear-gradient(to bottom,#000 66%,transparent 100%)}",
  ".hrh-root:not([data-ready=true]) .hrh-view,.hrh-root:not([data-ready=true]) .hrh-count,.hrh-root:not([data-ready=true]) .hrh-fade{visibility:hidden}",
  ".hrh-root[data-ready=true] .hrh-ch{animation:hrh-rise .7s cubic-bezier(.2,.75,.2,1) both}",
  ".hrh-root[data-ready=true] .hrh-port{animation:hrh-port .8s cubic-bezier(.2,.75,.2,1) .32s both}",
  ".hrh-port img{width:100%;height:100%;object-fit:cover;object-position:center top;filter:grayscale(100%) contrast(1.08)}",
  ".hrh-root[data-ready=true] .hrh-fade{animation:hrh-fade .7s ease-out .55s both}",
  ".hrh-ed-bg{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}",
  ".hrh-geo{position:absolute;border-radius:9999px;background:radial-gradient(circle at 35% 35%,rgba(10,10,10,0.065),rgba(10,10,10,0.015) 65%,transparent 75%)}",
  ".hrh-geo-tl{width:clamp(220px,30vw,440px);height:clamp(220px,30vw,440px);left:-8%;top:-12%}",
  ".hrh-geo-c{width:clamp(280px,36vw,520px);height:clamp(280px,36vw,520px);left:54%;top:48%;transform:translate(-50%,-50%)}",
  ".hrh-star{position:absolute;left:clamp(13px,3.2vw,48px);top:42%;transform:translate(-50%,-50%);color:var(--hrh-fg);opacity:.85}",
  ".hrh-dots{position:absolute;right:clamp(12px,2.2vw,32px);top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:10px}",
  ".hrh-dots-line{width:1px;height:28px;background:rgba(10,10,10,0.18)}",
  ".hrh-dot{width:5px;height:5px;border-radius:9999px;border:1px solid rgba(10,10,10,0.45)}",
  ".hrh-dot.is-on{background:var(--hrh-fg);border-color:var(--hrh-fg)}",
  ".hrh-ed-top{position:absolute;left:0;right:0;top:0;z-index:4;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:clamp(18px,2.4vw,30px) clamp(20px,3.5vw,56px);font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--hrh-fg)}",
  ".hrh-ed-top-l{display:flex;align-items:center;gap:16px}",
  ".hrh-ed-rule{display:inline-block;width:clamp(40px,8vw,120px);height:1px;background:rgba(10,10,10,0.18)}",
  ".hrh-ed-aside{position:absolute;right:clamp(24px,5vw,84px);top:clamp(96px,18vh,180px);z-index:4;max-width:290px;display:flex;align-items:flex-start;gap:14px;font-size:clamp(13.5px,1.05vw,15.5px);line-height:1.5;color:#4A4A4A}",
  ".hrh-ed-aside-line{width:28px;height:1px;background:rgba(10,10,10,0.35);margin-top:9px;flex-shrink:0}",
  ".hrh-ed-aside strong{display:block;font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--hrh-fg);margin-bottom:5px}",
  ".hrh-nav{position:absolute;left:0;right:0;top:0;z-index:6;display:flex;align-items:center;justify-content:space-between;padding:var(--hrh-g);padding-top:calc(var(--hrh-g) * .7);padding-bottom:calc(var(--hrh-g) * .7);background:var(--hrh-bg);font-size:13px;font-weight:700;letter-spacing:.02em;text-transform:uppercase;line-height:1}",
  ".hrh-nav a{color:inherit;text-decoration:none;display:inline-flex;align-items:center;gap:4px}",
  ".hrh-nav a:hover{opacity:.7}",
  ".hrh-links{position:absolute;left:50%;transform:translateX(-50%);display:flex;gap:.7em;white-space:nowrap}",
  ".hrh-links span{opacity:.75}",
  ".hrh-foot{position:absolute;left:0;right:0;bottom:0;z-index:4;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:20px;padding:clamp(18px,2.4vw,30px) clamp(20px,3.5vw,56px)}",
  ".hrh-bio-wrap{display:flex;flex-direction:column;gap:14px;max-width:38em}",
  ".hrh-bio-row{display:flex;align-items:stretch;gap:12px}",
  ".hrh-bio-bar{width:2px;background:var(--hrh-fg);flex-shrink:0;opacity:.85}",
  ".hrh-bio{margin:0;font-size:clamp(13.5px,1.15vw,16.5px);font-weight:500;line-height:1.5;letter-spacing:-0.01em;color:#4A4A4A}",
  ".hrh-ctas{display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding-top:2px}",
  ".hrh-cta-primary{display:inline-flex;align-items:center;gap:8px;padding:10px 20px;border-radius:9999px;background:var(--hrh-fg);color:var(--hrh-bg);text-decoration:none;font-size:12.5px;font-weight:600;letter-spacing:.01em;white-space:nowrap;transition:transform .2s cubic-bezier(.16,1,.3,1),opacity .2s}",
  ".hrh-cta-primary:hover{transform:translateY(-1px);opacity:.9}",
  ".hrh-cta-secondary{display:inline-flex;align-items:center;gap:10px;color:var(--hrh-fg);text-decoration:none;font-size:12.5px;font-weight:600;letter-spacing:.01em;white-space:nowrap;transition:opacity .2s}",
  ".hrh-cta-secondary:hover{opacity:.72}",
  ".hrh-cta-play{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;border:1px solid rgba(10,10,10,0.28);background:rgba(255,255,255,0.75);color:var(--hrh-fg);flex-shrink:0}",
  ".hrh-ed-idx{display:flex;align-items:center;gap:14px;font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11px;font-weight:600;letter-spacing:.12em;color:var(--hrh-fg)}",
  ".hrh-caret{display:inline-block;width:2px;height:1em;margin-left:3px;vertical-align:-0.12em;background:currentColor;animation:hrh-blink .85s steps(2,end) infinite}",
  ".hrh-scroll-pill{display:inline-flex;align-items:center;gap:10px;font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap}",
  ".hrh-scroll-icon{display:inline-flex;align-items:center;justify-content:center;width:20px;height:32px;border-radius:9999px;border:1.5px solid var(--hrh-fg)}",
  ".hrh-count{position:absolute;left:0;top:0;z-index:3;display:inline-flex;align-items:center;gap:7px;font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;line-height:1;white-space:nowrap;color:var(--hrh-fg)}",
  ".hrh-grid{position:absolute;inset:0;z-index:5;pointer-events:none}",
  ".hrh-card{position:absolute;left:0;top:0;opacity:0}",
  ".hrh-card-img{position:relative;overflow:hidden;background:#141414}",
  ".hrh-card-img img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}",
  ".hrh-cap{display:flex;justify-content:space-between;padding-top:10px;font-size:12px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;line-height:1}",
  "@keyframes hrh-rise{from{transform:translateY(60%);filter:blur(12px);opacity:0}60%{opacity:1}to{transform:none;filter:blur(0);opacity:1}}",
  "@keyframes hrh-port{from{clip-path:inset(0 0 100% 0);filter:blur(8px)}to{clip-path:inset(0 0 0 0);filter:blur(0)}}",
  "@keyframes hrh-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
  "@keyframes hrh-blink{50%{opacity:0}}",
  "@media (max-width:899px){.hrh-ed-aside,.hrh-dots,.hrh-ed-idx{display:none}.hrh-foot{grid-template-columns:1fr;justify-items:start;gap:16px}.hrh-scroll-pill{justify-self:start;flex-direction:row;gap:8px;padding-top:2px}}",
  "@media (max-width:719px){.hrh-links,.hrh-star,.hrh-ed-top-r{display:none}.hrh-ed-top{font-size:10px}.hrh-ed-rule{display:none}.hrh-count{font-size:10px;letter-spacing:.1em}.hrh-line-stack{text-align:center;align-items:center}.hrh-foot{padding:14px 16px;gap:10px}.hrh-bio-wrap{gap:10px;width:100%}.hrh-bio{font-size:12px;line-height:1.38}.hrh-ctas{flex-wrap:nowrap;justify-content:flex-start;gap:8px;width:100%}.hrh-cta-primary{padding:7px 12px;font-size:11px;gap:5px}.hrh-cta-secondary{font-size:11px;gap:5px}.hrh-cta-play{width:26px;height:26px}}",
  "@media (prefers-reduced-motion:reduce){.hrh-root[data-ready=true] .hrh-ch,.hrh-root[data-ready=true] .hrh-port,.hrh-root[data-ready=true] .hrh-fade{animation:none}}",
].join("\n");

const px = (v: number) => v.toFixed(2) + "px";

function prefersReduced() {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export default function HelixRibbonHero({
  height = "100svh",
  screens = 5,
  greeting = "Hey, I'm",
  name = "Dwi Cahya",
  portrait = DEFAULT_PORTRAIT,
  portraitAlt = "Portrait of M. Dwi Cahya Winantio",
  projects = DEFAULT_PROJECTS,
  brand = "dc.",
  brandLogo,
  showNav = true,
  links = DEFAULT_LINKS,
  cta = { label: "Book a call", href: "/contact?tab=booking" },
  secondaryCta = { label: "View My Work", href: "/works" },
  cvCta = null,
  count = "( Selected Works )",
  bio = "M. Dwi Cahya Winantio is a full-stack developer based in Banjarmasin building precision web applications, APIs, and motion-driven interfaces.",
  scrollHint = "Scroll down",
  background = "1F1E1E",
  foreground = "#000000",
  autoPlay = false,
  fontHref = FONT_HREF,
  heroOnly = false,
  headlineScale = 1,
  typewriterBio = false,
  editorialMotto = "BUILD · DESIGN · INNOVATE",
  editorialAside = "A Full Stack Developer focused on building modern web applications, scalable systems, and seamless user experiences.",
  className,
}: HelixRibbonHeroProps) {
  const rootRef = React.useRef<HTMLElement | null>(null);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const viewRef = React.useRef<HTMLDivElement | null>(null);
  const groupRef = React.useRef<HTMLDivElement | null>(null);
  const screwRef = React.useRef<HTMLDivElement | null>(null);
  const l1Ref = React.useRef<HTMLHeadingElement | null>(null);
  const l2Ref = React.useRef<HTMLDivElement | null>(null);
  const portRef = React.useRef<HTMLDivElement | null>(null);
  const countRef = React.useRef<HTMLDivElement | null>(null);
  const footRef = React.useRef<HTMLDivElement | null>(null);
  const asideRef = React.useRef<HTMLDivElement | null>(null);
  const topMetaRef = React.useRef<HTMLDivElement | null>(null);
  const bioTextRef = React.useRef<HTMLSpanElement | null>(null);
  const caretRef = React.useRef<HTMLSpanElement | null>(null);
  const gridRef = React.useRef<HTMLDivElement | null>(null);

  // The ribbon's lower end leaves the screen last, while the grid lands, so
  // the grid's six sit at its upper end and are gone before their tiles arrive.
  const ribbon = projects.slice(0, 12).reverse();
  const tiles = projects.slice(0, 6);
  const [ready, setReady] = React.useState(false);
  const [reduced] = React.useState(() => prefersReduced());
  const [isMobile, setIsMobile] = React.useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 720 : false
  );

  // Lay out once the faces are in (or after 2.5 s without them), so the
  // headline is measured once and its intro plays once.
  React.useEffect(() => {
    let live = true;
    const go = () => {
      if (live) setReady(true);
    };
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    const t = window.setTimeout(go, 2500);
    if (fonts && typeof fonts.load === "function") {
      Promise.all([
        fonts.load("400 100px Anton"),
        fonts.load("700 13px 'Inter Tight'"),
      ])
        .catch(() => undefined)
        .then(go);
    } else {
      window.setTimeout(go, 0);
    }
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, []);

  React.useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const view = viewRef.current;
    const group = groupRef.current;
    const screw = screwRef.current;
    const l1 = l1Ref.current;
    const l2 = l2Ref.current;
    const port = portRef.current;
    const countEl = countRef.current;
    const foot = footRef.current;
    const grid = gridRef.current;
    if (
      !ready ||
      !root ||
      !stage ||
      !view ||
      !l1 ||
      !l2 ||
      !port ||
      !countEl ||
      !foot ||
      (!heroOnly && (!group || !screw || !grid))
    ) {
      return;
    }
    const slices = screw ? (Array.from(screw.children) as HTMLDivElement[]) : [];
    const cards = grid ? (Array.from(grid.children) as HTMLDivElement[]) : [];
    const n = ribbon.length;
    const tilesLen = tiles.length;
    const S = HELIX.slices;

    // ---- layout, redone on resize and when the fonts land ----
    const L = {
      W: 0,
      H: 0,
      R: 0,
      cw: 0,
      ch: 0,
      pitch: 0,
      dTheta: 0,
      persp: 0,
      zHead: 0,
      l1x: 0,
      l2x: 0,
      cols: 3,
      slot: [] as { x: number; y: number }[],
      tw: 0,
      th: 0,
      gridH: 0,
      top: 0,
      g: 0,
    };

    let cur = 0;
    let goal = 0;
    let lastTyped = -1;
    const shade = new Float32Array(slices.length).fill(-1);

    const draw = (force?: boolean) => {
      const p = cur;
      const { W, H } = L;
      if (!W) return;
      const calm = reduced;
      const gatedType = heroOnly && typewriterBio && !calm;

      if (gatedType && bioTextRef.current) {
        const typeP = seg(p, 0.02, 0.54);
        const nextLen = Math.floor(typeP * bio.length);
        if (nextLen !== lastTyped) {
          lastTyped = nextLen;
          bioTextRef.current.textContent = bio.slice(0, nextLen);
          if (caretRef.current) {
            caretRef.current.style.opacity = nextLen < bio.length ? "1" : "0";
          }
        }
      }

      // headline + chrome
      const hd = heroOnly
        ? (() => {
            const t = easeInOut(seg(p, gatedType ? 0.54 : 0.06, gatedType ? 0.99 : 0.96));
            return { l1: t, l2: -t, gone: t >= 1 };
          })()
        : headline(p);
      const out = calm ? 1 - seg(p, PHASE.calmOut[0], PHASE.calmOut[1]) : 1;
      const shift = W * 0.95;
      const z = L.zHead;
      const s = L.persp / (L.persp - z);
      const setHead = (el: HTMLElement, dx: number) => {
        const x = Number(el.dataset.x) + dx / s;
        const y = Number(el.dataset.y);
        el.style.transform =
          "translate3d(" + px(x) + "," + px(y) + "," + px(z) + ")";
        el.style.opacity = calm ? String(out) : hd.gone ? "0" : "1";
      };
      setHead(l1, calm ? 0 : hd.l1 * shift);
      setHead(port, calm ? 0 : hd.l1 * shift);
      setHead(l2, calm ? 0 : hd.l2 * shift);
      const bioT = calm
        ? 1 - out
        : seg(
            p,
            heroOnly ? (gatedType ? 0.62 : 0) : PHASE.bio[0],
            heroOnly ? (gatedType ? 0.78 : 0.35) : PHASE.bio[1]
          );
      foot.style.opacity = String(1 - bioT);
      foot.style.transform = "translateY(" + px(bioT * 40) + ")";
      if (asideRef.current) {
        asideRef.current.style.opacity = String(1 - bioT);
        asideRef.current.style.transform = "translateY(" + px(-bioT * 24) + ")";
      }
      if (topMetaRef.current) {
        topMetaRef.current.style.opacity = String(1 - bioT);
      }
      const cT = calm
        ? 1 - out
        : seg(
            p,
            heroOnly ? (gatedType ? 0.58 : 0.05) : PHASE.split[0],
            heroOnly ? (gatedType ? 0.74 : 0.42) : PHASE.split[0] + 0.08
          );
      countEl.style.opacity = String(1 - cT);
      countEl.style.transform = "translateX(" + px(-cT * 30) + ")";

      if (heroOnly) return;

      // helix
      const hx = helix(p);
      if (!group || !screw) return;
      if (calm || hx.t <= 0 || hx.t >= 1) {
        group.style.visibility = "hidden";
      } else {
        group.style.visibility = "visible";
        const span = (L.pitch * ((n - 1) * L.dTheta)) / (Math.PI * 2);
        const reach = H / 2 + span / 2 + L.ch * 1.6;
        const rise = reach - hx.rise * 2 * reach;
        const phi = hx.spin;
        const screwY = -(L.pitch * phi) / (Math.PI * 2);
        const centre = -(span / 2) + screwY;
        group.style.transform =
          "translate3d(" +
          px(-W * 0.04) +
          "," +
          px(rise - centre) +
          "," +
          px(-L.R) +
          ") rotateZ(" +
          HELIX.tiltZ +
          "deg) rotateX(" +
          HELIX.tiltX +
          "deg)";
        screw.style.transform =
          "rotateY(" +
          ((phi * 180) / Math.PI).toFixed(3) +
          "deg) translateY(" +
          px(screwY) +
          ")";
        for (let k = 0; k < slices.length; k++) {
          const i = Math.floor(k / (2 * S));
          const j = Math.floor(k / 2) % S;
          const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S) + phi;
          const c = k % 2 ? -Math.cos(a) : Math.cos(a);
          if (c < -0.05) continue;
          const b = 0.66 + 0.34 * Math.max(0, c);
          if (force || Math.abs(b - shade[k]) > 0.015) {
            shade[k] = b;
            slices[k].style.filter =
              "grayscale(100%) brightness(" + b.toFixed(3) + ")";
          }
        }
      }

      // grid
      const scrollY = gridScroll(p);
      const avail = H - L.top - L.g;
      const landY = H * 0.4;
      const endY =
        L.gridH <= avail ? L.top + (avail - L.gridH) / 2 : H - L.g - L.gridH;
      const baseY = landY + (endY - landY) * scrollY;
      for (let i = 0; i < cards.length; i++) {
        const el = cards[i];
        const slot = L.slot[i];
        const t = calm
          ? seg(p, PHASE.calmIn[0], PHASE.calmIn[1])
          : gridCard(p, i);
        if (t <= 0) {
          el.style.opacity = "0";
          continue;
        }
        const img = el.firstElementChild as HTMLElement;
        const cap = el.lastElementChild as HTMLElement;
        if (calm) {
          el.style.opacity = String(t);
          el.style.transform =
            "translate(" + px(slot.x) + "," + px(baseY + slot.y) + ")";
          img.style.width = px(L.tw);
          img.style.height = px(L.th);
          cap.style.opacity = "1";
          continue;
        }
        // from the top edge, where the ribbon left, larger and tipped back
        const k = 1 - t;
        const grow = 1 + 0.4 * k;
        const w = L.tw * grow;
        const h = L.th * grow;
        const row = Math.floor(i / L.cols);
        const col = i % L.cols;
        const sx = slot.x - (w - L.tw) / 2;
        const sy = baseY + slot.y;
        let fromX = sx;
        let fromY = sy;
        if (row > 0) fromY = H + h * 0.1;
        else if (col === 0) fromX = -w * 1.05;
        else if (col === L.cols - 1) fromX = W + w * 0.05;
        else fromY = -h * 1.05;
        const x = sx + (fromX - sx) * k;
        const y = sy + (fromY - sy) * k;
        img.style.width = px(w);
        img.style.height = px(h);
        el.style.width = px(w);
        el.style.opacity = String(Math.min(1, t * 3));
        img.style.filter = k > 0.01 ? "blur(" + (k * 7).toFixed(2) + "px)" : "";
        el.style.transform =
          "translate(" +
          px(x) +
          "," +
          px(y) +
          ") perspective(" +
          px(L.persp) +
          ") rotateX(" +
          (k * 16).toFixed(2) +
          "deg)";
        cap.style.opacity = String(seg(t, 0.8, 1));
      }
    };

    const layout = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;
      L.W = W;
      L.H = H;
      const mobile = W < 720;
      setIsMobile(mobile);
      const g = parseFloat(getComputedStyle(foot).paddingLeft) || 24;
      L.g = g;

      // helix
      const U = Math.max(Math.min(W, H * 1.6), H * 0.62);
      L.cw = U * 0.4;
      L.ch = L.cw / 1.5;
      L.dTheta = (Math.PI * 2) / HELIX.perTurn;
      L.R = L.cw / L.dTheta;
      L.pitch = L.ch * HELIX.pitch;
      L.persp = U * 1.05;
      view.style.perspective = px(L.persp);
      const sw = 2 * L.R * Math.sin(L.dTheta / S / 2);
      const dy = (L.pitch * (L.dTheta / S)) / (Math.PI * 2);
      const skew = (Math.atan2(dy, sw) * 180) / Math.PI;
      for (let k = 0; k < slices.length; k++) {
        const back = k % 2;
        const i = Math.floor(k / (2 * S));
        const j = Math.floor(k / 2) % S;
        const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S);
        const y = -(L.pitch * a) / (Math.PI * 2);
        const el = slices[k];
        el.style.width = px(sw + 2);
        el.style.height = px(L.ch);
        el.style.backgroundSize = px(sw * S) + " " + px(L.ch);
        el.style.backgroundPosition =
          px(1 - (back ? S - 1 - j : j) * sw) + " 0px";
        el.style.transform =
          "rotateY(" +
          ((a * 180) / Math.PI).toFixed(3) +
          "deg) translate3d(" +
          px(-sw / 2 - 1) +
          "," +
          px(y - L.ch / 2 + dy / 2) +
          "," +
          px(L.R) +
          ") skewY(" +
          (-skew).toFixed(3) +
          "deg)" +
          (back ? " translateX(" + px(sw + 2) + ") rotateY(180deg)" : "");
      }

      // headline — Bold Editorial lockup: oversized name + overlapping B&W portrait
      L.zHead = -L.R * 0.45;
      const s = L.persp / (L.persp - L.zHead);
      l1.style.fontSize = "100px";
      l2.style.fontSize = "100px";
      const w2 = l2.offsetWidth;
      const cap = 0.86;
      const base = 0.925;
      const nameUnits = Math.max(w2 / 100, 3.5);
      const eyebrowScale = mobile ? 0.44 : 0.48;
      const lg = cap * (mobile ? 0.06 : 0.08);
      const nameLines = mobile && name.trim().includes(" ") ? 2 : 1;
      const bh = cap * (nameLines + eyebrowScale) + lg;
      const f =
        Math.min(
          ((mobile ? 0.88 : 0.68) * W) / nameUnits,
          ((mobile ? 0.28 : 0.32) * H) / bh
        ) * headlineScale;
      const f1 = f * eyebrowScale;
      const capH1 = cap * f1;
      const capH2 = cap * f * (nameLines === 2 ? 1.94 : 1);
      const totalW = nameUnits * f;
      const left = -totalW / 2;
      // Portrait integrated into the headline composition:
      // on mobile: portrait centered above, headline below; on desktop: overlapping middle-right
      const portH = mobile
        ? Math.min(H * 0.22, W * 0.44)
        : cap * f * 2.95;
      const portW = portH * 0.76;
      const mobileGap = Math.max(10, H * 0.015);
      const mobileHeadH = capH1 + lg * f + capH2;
      const mobileBlockH = portH + mobileGap + mobileHeadH + 22;
      const topY = mobile
        ? -H * 0.14 - mobileBlockH / 2 + portH + mobileGap
        : H * 0.02 - mobileHeadH / 2;

      l1.style.fontSize = px(f1 / s);
      l1.dataset.x = String(mobile ? -l1.offsetWidth / 2 : left / s);
      l1.dataset.y = String((topY - base * f1 + capH1) / s);

      const y2Top = topY + capH1 + lg * f;
      l2.style.fontSize = px(f / s);
      l2.dataset.x = String(mobile ? -l2.offsetWidth / 2 : left / s);
      l2.dataset.y = String((y2Top - base * f + cap * f) / s);

      L.l1x = left;
      L.l2x = left;

      const portX = mobile ? -portW / 2 : left + totalW * 0.43;
      const portY = mobile ? topY - mobileGap - portH : y2Top - portH * 0.52;
      port.style.width = px(portW / s);
      port.style.height = px(portH / s);
      port.dataset.x = String(portX / s);
      port.dataset.y = String(portY / s);

      const baseline2 = y2Top + capH2;
      countEl.style.left = px(
        mobile ? W / 2 - countEl.offsetWidth / 2 : W / 2 + left
      );
      countEl.style.top = px(H / 2 + baseline2 + (mobile ? 12 : 20));

      // grid
      const cols = mobile ? 2 : 3;
      const gx = mobile ? 12 : Math.round(g * 0.9);
      const gy = mobile ? 22 : Math.round(g * 1.2);
      const navH = (stage.querySelector(".hrh-nav") as HTMLElement | null)?.offsetHeight ?? 80;
      L.cols = cols;
      L.tw = (W - 2 * g - (cols - 1) * gx) / cols;
      L.th = L.tw / 1.5;
      const capRow = 22;
      const rows = Math.ceil(tilesLen / cols);
      L.gridH = rows * (L.th + capRow) + (rows - 1) * gy;
      L.top = navH + (mobile ? 12 : g * 0.6);
      L.slot = Array.from({ length: tilesLen }, (_, i) => ({
        x: g + (i % cols) * (L.tw + gx),
        y: Math.floor(i / cols) * (L.th + capRow + gy),
      }));
      cards.forEach((c) => {
        const img = c.firstElementChild as HTMLElement;
        img.style.width = px(L.tw);
        img.style.height = px(L.th);
        c.style.width = px(L.tw);
      });
      draw(true);
    };

    // ---- scroll, autoplay, loop ----
    const target = () => {
      const r = root.getBoundingClientRect();
      const run = r.height - stage.offsetHeight;
      return run > 0 ? clamp01(-r.top / run) : 0;
    };
    let auto = autoPlay && !reduced && target() < 0.002;
    let autoT0 = -1;
    const INTRO = 1400;
    const stop = () => {
      if (!auto) return;
      auto = false;
      goal = target();
    };
    let raf = 0;
    let last = performance.now();
    const start = last;
    let visible = true;

    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (auto) {
        if (now - start > INTRO) {
          if (autoT0 < 0) autoT0 = now;
          goal = autoProgress(now - autoT0);
        } else goal = 0;
      } else goal = target();
      if (reduced) cur = goal;
      else {
        const k = 1 - Math.exp(-dt / (auto ? 40 : 110));
        cur += (goal - cur) * k;
        if (Math.abs(goal - cur) < 0.00005) cur = goal;
      }
      draw();
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver((es) => {
            visible = Boolean(es[es.length - 1]?.isIntersecting);
            if (visible && !raf) {
              last = performance.now();
              raf = requestAnimationFrame(tick);
            }
          })
        : null;
    io?.observe(root);

    const onUser = () => stop();
    const onScroll = () => {
      if (auto && Math.abs(target() - 0) > 0.002) stop();
    };
    window.addEventListener("wheel", onUser, { passive: true });
    window.addEventListener("touchstart", onUser, { passive: true });
    window.addEventListener("keydown", onUser);
    window.addEventListener("scroll", onScroll, { passive: true });
    let disposed = false;
    const ro = new ResizeObserver(() => layout());
    ro.observe(stage);
    layout();
    document.fonts?.ready?.then(() => {
      if (!disposed) {
        layout();
        draw(true);
      }
    });
    cur = auto ? 0 : target();
    draw(true);
    root.setAttribute("data-ready", "true");
    raf = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io?.disconnect();
      window.removeEventListener("wheel", onUser);
      window.removeEventListener("touchstart", onUser);
      window.removeEventListener("keydown", onUser);
      window.removeEventListener("scroll", onScroll);
    };
  }, [ready, reduced, autoPlay, heroOnly, headlineScale, typewriterBio, bio, greeting, name, ribbon.length, tiles.length]);

  const letters = (text: string, delay0: number) =>
    Array.from(text).map((c, i) => (
      <span
        key={i}
        className="hrh-ch"
        style={{ animationDelay: delay0 + i * 0.045 + "s" }}
      >
        {c === " " ? (
          <span style={{ display: "inline-block", width: "0.12em" }} />
        ) : (
          c
        )}
      </span>
    ));
  const firstWord = greeting.split(" ")[0];
  const restWords = greeting.slice(firstWord.length);
  const nameTokens = name.trim().split(/\s+/);
  const splitMobileName = isMobile && nameTokens.length > 1;
  const nameLine1 = splitMobileName ? nameTokens.slice(0, -1).join(" ") : name;
  const nameLine2 = splitMobileName ? nameTokens[nameTokens.length - 1]! : "";

  return (
    <section
      ref={rootRef}
      className={"hrh-root" + (className ? " " + className : "")}
      style={{
        height: "calc(" + height + " * " + (screens + 1) + ")",
        ["--hrh-bg" as string]: background,
        ["--hrh-fg" as string]: foreground,
      }}
      aria-label={greeting + " " + name}
    >
      {fontHref && <link rel="stylesheet" href={fontHref} />}
      <style>{CSS}</style>
      <div ref={stageRef} className="hrh-stage" style={{ height, width: "100%" }}>
        {/* Editorial geometric monochrome fields & margin markers */}
        <div className="hrh-ed-bg" aria-hidden="true">
          <div className="hrh-geo hrh-geo-tl" />
          <div className="hrh-geo hrh-geo-c" />
          <svg
            className="hrh-star"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 0L14.2 9.8L24 12L14.2 14.2L12 24L9.8 14.2L0 12L9.8 9.8Z" />
          </svg>
          <div className="hrh-dots">
            <span className="hrh-dots-line" />
            <span className="hrh-dot is-on" />
            <span className="hrh-dot" />
            <span className="hrh-dot" />
            <span className="hrh-dot" />
            <span className="hrh-dots-line" />
          </div>
        </div>

        {!showNav && (
          <div ref={topMetaRef} className="hrh-ed-top hrh-fade">
            <div className="hrh-ed-top-l">
              <span>PORTFOLIO</span>
              <span className="hrh-ed-rule" aria-hidden="true" />
            </div>
            <span className="hrh-ed-top-r">{editorialMotto}</span>
          </div>
        )}

        <div ref={viewRef} className="hrh-view">
          <div className="hrh-scene">
            <h1
              ref={l1Ref}
              className="hrh-line hrh-line-eyebrow"
              style={{ margin: 0 }}
              aria-label={greeting + " " + name}
            >
              <span data-lead="" style={{ display: "inline-block" }}>
                {letters(firstWord + " ", 0.08)}
              </span>
              {letters(
                restWords.trimStart(),
                0.08 + (firstWord.length + 1) * 0.045
              )}
            </h1>
            <div ref={portRef} className="hrh-port">
              <img
                src={portrait}
                alt={portraitAlt}
                width={480}
                height={600}
                style={{ maxWidth: "none" }}
                draggable={false}
              />
            </div>
            <div
              ref={l2Ref}
              className={"hrh-line" + (splitMobileName ? " hrh-line-stack" : "")}
              aria-hidden="true"
            >
              {splitMobileName ? (
                <>
                  <span>{letters(nameLine1, 0.28)}</span>
                  <span>{letters(nameLine2, 0.44)}</span>
                </>
              ) : (
                letters(name, 0.3)
              )}
            </div>
            {!heroOnly && (
              <div
                ref={groupRef}
                className="hrh-group"
                aria-hidden="true"
                style={{ visibility: "hidden" }}
              >
                <div ref={screwRef} className="hrh-screw">
                  {ribbon.flatMap((pr, i) =>
                    Array.from({ length: HELIX.slices * 2 }, (_, j) => (
                      <div
                        key={i + "-" + j}
                        className="hrh-slice"
                        style={{
                          backgroundImage: "url(" + JSON.stringify(pr.src) + ")",
                        }}
                      />
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div ref={countRef} className="hrh-count">
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="hrh-fade"
            aria-hidden="true"
          >
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
          </svg>
          <span className="hrh-fade" style={{ display: "block" }}>
            {count}
          </span>
        </div>

        <div ref={asideRef} className="hrh-ed-aside hrh-fade">
          <span className="hrh-ed-aside-line" aria-hidden="true" />
          <div>
            <strong>TURNING IDEAS INTO DIGITAL EXPERIENCES.</strong>
            <span>{editorialAside}</span>
          </div>
        </div>

        {!heroOnly && (
          <div ref={gridRef} className="hrh-grid">
            {tiles.map((pr, i) => (
              <div key={i} className="hrh-card">
                <div className="hrh-card-img">
                  <img
                    src={pr.src}
                    alt={pr.title}
                    width={720}
                    height={480}
                    style={{ maxWidth: "none" }}
                    loading="lazy"
                    draggable={false}
                  />
                </div>
                <div className="hrh-cap" style={{ opacity: 0 }}>
                  <span>{pr.title}</span>
                  <span>
                    {i + 1}/{tiles.length}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        <div ref={footRef} className="hrh-foot">
          <div className="hrh-bio-wrap hrh-fade">
            <div className="hrh-bio-row">
              <span className="hrh-bio-bar" aria-hidden="true" />
              <p className="hrh-bio">
                {heroOnly && typewriterBio && !reduced ? (
                  <>
                    <span className="sr-only">{bio}</span>
                    <span ref={bioTextRef} aria-hidden="true" />
                    <span ref={caretRef} className="hrh-caret" aria-hidden="true" />
                  </>
                ) : (
                  bio
                )}
              </p>
            </div>  
            {!showNav && (
              <div className="hrh-ctas">
                <a href={cta.href} className="hrh-cta-primary">
                  <span>{cta.label}</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a href={secondaryCta.href} className="hrh-cta-secondary">
                  <span className="hrh-cta-play" aria-hidden="true">
                    <svg width="10" height="12" viewBox="0 0 10 12" fill="currentColor">
                      <path d="M1 1.5l8 4.5-8 4.5z" />
                    </svg>
                  </span>
                  <span>{secondaryCta.label}</span>
                </a>
                {cvCta?.href && (
                  <a
                    href={cvCta.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hrh-cta-secondary"
                  >
                    <span className="hrh-cta-play" aria-hidden="true">
                      <FileText size={13} />
                    </span>
                    <span>{cvCta.label}</span>
                  </a>
                )}
              </div>
            )}
            <div className="hrh-ed-idx">
              <span className="hrh-ed-rule" aria-hidden="true" />
            </div>
          </div>

          <div className="hrh-scroll-pill hrh-fade" aria-hidden="true">
            <span className="hrh-scroll-icon">
              <svg width="10" height="12" viewBox="0 0 10 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M5 1v9M2 7l3 3 3-3" />
              </svg>
            </span>
            <span>{scrollHint}</span>
          </div>

          <div aria-hidden="true" />
        </div>

        {showNav && (
          <nav className="hrh-nav hrh-fade" aria-label="Helix Hero Navigation">
            <a href="/" className="inline-flex items-center gap-2">
              {brandLogo && (
                <img
                  src={brandLogo}
                  alt=""
                  width={26}
                  height={26}
                  style={{ width: 26, height: 26, borderRadius: "9999px", objectFit: "cover" }}
                />
              )}
              <span>{brand}</span>
            </a>
            <div className="hrh-links">
              {links.map((l, i) => (
                <React.Fragment key={l.label}>
                  {i > 0 && <span aria-hidden="true">/</span>}
                  <a href={l.href}>{l.label}</a>
                </React.Fragment>
              ))}
            </div>
            <a href={cta.href}>
              <span>{cta.label}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </nav>
        )}
      </div>
    </section>
  );
}
