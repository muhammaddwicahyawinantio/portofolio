'use client';

import * as React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SilkBackground } from './SilkBackground.jsx';
import {
  makeRope,
  nearestFree,
  polyLength,
  resample,
  restPath,
  round2 as round,
  scrollProgress,
  smoothPath,
  stepRope,
  stepWind,
  tiePath,
  type Pt,
  type Rope,
} from './string-tie-cord.js';

/**
 * String Tie Footer — Swiss Monochrome interactive string-and-button envelope footer.
 * Scroll it into view and the cord winds itself shut, the top button turning as
 * it goes; once sealed, the signature writes itself in. Click either button to
 * unwind the cord, fold back the flap, and reveal the tucked note.
 */

export type SocialIconKind =
  | 'email'
  | 'whatsapp'
  | 'github'
  | 'linkedin'
  | 'instagram'
  | 'x'
  | 'youtube'
  | 'tiktok'
  | 'globe';

export type ContactLink = { label: string; href: string; icon?: SocialIconKind };

export type EnvelopeNote = {
  kicker?: string;
  text?: string;
  cta?: string;
  ctaHref?: string;
};

export interface StringTieFooterProps {
  meta?: string[];
  title?: string;
  titleAccent?: string;
  tapes?: string[];
  email?: string;
  phone?: string;
  links?: ContactLink[];
  regards?: string;
  signature?: string[];
  signatureText?: string;
  signatureLabel?: string;
  note?: EnvelopeNote;
  copiedLabel?: string;
  height?: string;
  paper?: string;
  ink?: string;
  bodyInk?: string;
  accent?: string;
  cord?: string;
  fontDisplay?: string;
  fontSans?: string;
  fontScript?: string;
  grain?: number;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
  showSilk?: boolean;
  className?: string;
}

const DEFAULT_META = ['Portfolio', '2026', 'Banjarmasin, ID'];
const DEFAULT_TAPES = ['Looking Forward to', 'Connect with You!'];
const DEFAULT_LINKS: ContactLink[] = [
  { label: 'GitHub', href: 'https://github.com' },
  { label: 'LinkedIn', href: 'https://linkedin.com' },
];
const DEFAULT_NOTE: EnvelopeNote = {
  kicker: 'Available for work',
  text: 'Got a project, a role or just a hello? My inbox is open — I answer every letter.',
  cta: 'Book a call',
};

const DEFAULT_SIGNATURE = [
  'M12 118C26 96 38 62 50 26C53 16 59 14 59 26C59 50 54 78 51 104C58 76 70 46 84 26C89 18 95 20 94 32C92 56 87 82 90 100C92 108 100 107 106 98C110 90 114 82 122 76C113 71 101 79 99 92C97 103 108 105 116 94C120 88 123 80 125 74C123 86 121 98 127 101C133 104 139 98 143 90C147 82 149 75 152 72C154 78 152 86 158 84C164 82 167 78 173 75C164 73 157 82 157 92C157 103 169 101 175 91C178 85 179 79 181 75C179 87 177 99 185 101C198 103 216 90 234 77',
  'M268 66C256 58 242 66 248 78C236 80 230 94 242 100C254 105 264 97 270 90',
  'M282 98L283.5 99.5',
  'M30 128C96 116 196 106 306 98',
];

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'>" +
  "<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/>" +
  "<feColorMatrix values='0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .9 0'/></filter>" +
  "<rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

const EASE = 'cubic-bezier(.22,1,.36,1)';

const CSS =
  '.stt{position:relative;isolation:isolate;overflow:hidden;overflow:clip;container-type:inline-size;width:100%;box-sizing:border-box;background:linear-gradient(to bottom,var(--stt-paper) 0,var(--stt-paper) 4px,var(--stt-ink) 4px);color:var(--stt-ink);font-family:var(--stt-sans);-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}' +
  ':where(.stt) *,:where(.stt) *::before,:where(.stt) *::after{box-sizing:border-box}' +
  ':where(.stt) button{appearance:none;background:none;border:0;padding:0;margin:0;font:inherit;color:inherit;cursor:pointer}' +
  ':where(.stt) a{color:inherit;text-decoration:none}' +
  ':where(.stt) h2,:where(.stt) p{margin:0}' +
  '.stt :focus-visible{outline:2px solid var(--stt-body-ink);outline-offset:4px;border-radius:4px}' +
  '.stt-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}' +
  '.stt-frame{--r:clamp(46px,5.2cqw,70px);--fold:0px;--R:clamp(26px,6.8cqw,92px);position:relative;display:flex;flex-direction:column;min-height:var(--stt-h)}' +
  '.stt.is-open .stt-frame{--fold:calc(var(--r) * 2.46)}' +
  '.stt-flapwrap{position:relative;z-index:3;pointer-events:none;filter:drop-shadow(0 calc(var(--r) * .1) calc(var(--r) * .16) rgba(0,0,0,.22))}' +
  '.stt-flap{position:relative;pointer-events:auto;background:var(--stt-paper);color:var(--stt-ink);clip-path:inset(0 0 var(--fold) 0 round 0 0 var(--R) var(--R));transition:clip-path .85s ' +
  EASE +
  ';padding:clamp(18px,2.8cqw,38px) clamp(16px,6cqw,110px) 0}' +
  '.stt-flap > :not(.silk-bg):not(.stt-crease){position:relative;z-index:2}' +
  '.stt-crease{position:absolute;z-index:2;left:0;right:0;bottom:var(--fold);height:calc(var(--r) * .5);pointer-events:none;background:linear-gradient(to top,rgba(0,0,0,.09),transparent);opacity:0;transition:opacity .5s,bottom .85s ' +
  EASE +
  '}' +
  '.stt.is-open .stt-crease{opacity:1}' +
  '.stt-meta{position:relative;display:flex;justify-content:space-between;gap:12px;font-size:clamp(11px,1.3cqw,16px);letter-spacing:.04em;text-transform:uppercase}' +
  '.stt-meta span{opacity:0;transform:translateY(-6px);transition:opacity .8s,transform .8s ' +
  EASE +
  '}' +
  '.stt-meta span:nth-child(2){transition-delay:.08s}.stt-meta span:nth-child(3){transition-delay:.16s}' +
  '.stt.is-in .stt-meta span{opacity:1;transform:none}' +
  '.stt-head{position:relative;display:flex;flex-direction:column;align-items:center;margin-top:clamp(16px,3.5cqw,48px)}' +
  '.stt-title{font-family:var(--stt-display);font-weight:700;font-size:clamp(42px,8.8cqw,124px);line-height:.9;letter-spacing:-.045em;white-space:nowrap;text-align:center;clip-path:inset(-.25em -.4em -.02em -.4em)}' +
  '.stt-title em{font-style:italic;letter-spacing:-.05em;margin-left:.06em;font-weight:600}' +
  '.stt-ch{display:inline-block;transform:translateY(105%);transition:transform 1.1s ' +
  EASE +
  ';transition-delay:calc(.15s + var(--i) * .045s)}' +
  '.stt.is-in .stt-ch{transform:none}' +
  '.stt.is-in .stt-title:hover .stt-ch{transition:transform .5s ' +
  EASE +
  '}' +
  '.stt.is-in .stt-title .stt-ch:hover{transform:translateY(-.045em)}' +
  '.stt-tapes{position:relative;display:flex;flex-direction:column;align-items:center;margin-top:clamp(8px,1.1cqw,14px);font-family:var(--stt-display);font-size:clamp(16px,2.6cqw,36px);line-height:1;letter-spacing:-.03em}' +
  '.stt-tape{position:relative;display:inline-block;padding:.12em .42em .16em;white-space:nowrap;clip-path:inset(-20% 100% -20% 0);transition:clip-path .75s ' +
  EASE +
  ',transform .5s ' +
  EASE +
  '}' +
  '.stt-tape::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--tb);clip-path:polygon(0 4%,1.2% 0,98.6% 3%,100% 0,99.2% 30%,100% 58%,98.8% 100%,1.6% 97%,0 100%,.9% 64%,0 34%);box-shadow:0 0 0 transparent;transition:filter .4s}' +
  '.stt-tape span{position:relative;color:var(--tc)}' +
  '.stt-tape-a{--tb:var(--stt-accent);--tc:#FAFAFA;transform:rotate(-1.6deg) translateX(-.2em);transition-delay:.75s,0s}' +
  '.stt-tape-b{--tb:var(--stt-ink);--tc:var(--stt-paper);margin-top:.06em;transform:rotate(.5deg) translateX(.12em);transition-delay:.95s,0s}' +
  '.stt.is-in .stt-tape{clip-path:inset(-20% -2% -20% -2%)}' +
  '.stt-tape:hover{transition-delay:0s,0s}' +
  '.stt-tape-a:hover{transform:rotate(-3deg) translate(-.24em,-.06em)}' +
  '.stt-tape-b:hover{transform:rotate(1.6deg) translate(.16em,-.05em)}' +
  '.stt-dock{position:relative;height:calc(var(--r) * 2.5);display:flex;justify-content:center;align-items:flex-end;padding-bottom:calc(var(--r) * .2)}' +
  '.stt-btn{position:relative;display:block;width:calc(var(--r) * 2);height:calc(var(--r) * 2);border-radius:50%;filter:drop-shadow(0 calc(var(--r) * .07) calc(var(--r) * .09) rgba(0,0,0,.32));transition:transform .45s ' +
  EASE +
  ',filter .45s ' +
  EASE +
  ';-webkit-tap-highlight-color:transparent}' +
  '.stt-btn:hover{transform:translateY(-3px) scale(1.025)}' +
  '.stt-btn:active{transform:translateY(0) scale(.97);transition-duration:.12s}' +
  '.stt-btn:focus-visible{outline-offset:6px;border-radius:50%}' +
  '.stt-spin{display:block;width:100%;height:100%;will-change:transform}' +
  '.stt-btn svg{display:block;width:100%;height:100%;max-width:none;overflow:visible}' +
  '.stt-gloss{position:absolute;inset:0;pointer-events:none}' +
  '.stt-btn-top{transition:transform .45s ' +
  EASE +
  ',filter .45s ' +
  EASE +
  ',opacity .4s}' +
  '.stt.is-open .stt-btn-top{opacity:0;pointer-events:none}' +
  '.stt-body{position:relative;z-index:2;flex:1;display:flex;flex-direction:column;color:var(--stt-body-ink);transition:margin-top .85s ' +
  EASE +
  '}' +
  '.stt-panel{position:absolute;inset:0;z-index:2;background:var(--stt-ink)}' +
  '.stt-panel::before{content:"";position:absolute;inset:0;pointer-events:none;background-image:' +
  GRAIN +
  ';background-size:220px;opacity:calc(var(--stt-grain) * .7);mix-blend-mode:soft-light}' +
  '.stt-dock-b{position:relative;z-index:4;height:calc(var(--r) * 2.05);display:flex;justify-content:center;align-items:flex-start;padding-top:calc(var(--r) * .12)}' +
  '.stt-content{position:relative;z-index:3;flex:1;display:grid;grid-template-columns:1fr auto;align-items:end;gap:20px;padding:clamp(10px,1.6cqw,20px) clamp(16px,7cqw,120px) clamp(16px,2.2cqw,28px)}' +
  '.stt-contacts{display:flex;flex-direction:column;gap:clamp(12px,1.4cqw,18px);font-size:clamp(13px,1.3cqw,16px);opacity:0;transform:translateY(14px);transition:opacity .9s .5s,transform .9s .5s ' +
  EASE +
  '}' +
  '.stt.is-in .stt-contacts{opacity:1;transform:none}' +
  '.stt-k{display:block;font-size:.82em;opacity:.62;margin-bottom:.28em;font-weight:400;letter-spacing:.06em;text-transform:uppercase}' +
  '.stt-v{position:relative;display:inline-flex;align-items:center;gap:.5em;font-weight:500;letter-spacing:.005em;text-align:left;transition:color .25s}' +
  '.stt-v:hover{color:var(--stt-paper)}' +
  '.stt-copied{font-size:.68em;font-weight:500;padding:.25em .65em;border-radius:99px;background:var(--stt-body-ink);color:var(--stt-ink);opacity:0;transform:translateX(-6px) scale(.9);transition:opacity .3s,transform .4s ' +
  EASE +
  '}' +
  '.stt-copied.is-on{opacity:1;transform:none}' +
  '.stt-links{display:flex;flex-direction:column;gap:.3em}' +
  '.stt-link{position:relative;display:inline-flex;align-items:center;gap:.35em;width:fit-content;padding-bottom:.06em;background:linear-gradient(currentColor,currentColor) 0 100%/100% 1px no-repeat;transition:background-size .5s ' +
  EASE +
  ',color .25s}' +
  '.stt-link:hover{background-size:0 1px;background-position:100% 100%;color:var(--stt-paper)}' +
  '.stt-link svg{width:.85em;height:.85em;flex:none;max-width:none;opacity:0;transform:translate(-4px,4px);transition:opacity .3s,transform .4s ' +
  EASE +
  '}' +
  '.stt-link:hover svg{opacity:1;transform:none}' +
  '.stt-social-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px}' +
  '.stt-social-btn{display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:999px;border:1px solid rgba(250,250,250,.28);color:var(--stt-body-ink);transition:background-color .2s,color .2s,border-color .2s,transform .2s}' +
  '.stt-social-btn:hover{background:var(--stt-body-ink);color:var(--stt-ink);border-color:var(--stt-body-ink);transform:translateY(-2px)}' +
  '.stt-social-btn svg{width:22px;height:22px;display:block}' +
  '.stt-regards{display:flex;flex-direction:column;align-items:center;padding-right:clamp(0px,2cqw,40px);opacity:0;transform:translateY(14px);transition:opacity .9s .65s,transform .9s .65s ' +
  EASE +
  '}' +
  '.stt.is-in .stt-regards{opacity:1;transform:none}' +
  '.stt-regards-t{font-family:var(--stt-display);font-size:clamp(16px,1.9cqw,26px);letter-spacing:-.035em;line-height:1;margin-right:-.4em}' +
  '.stt-sign{display:block;width:clamp(190px,24cqw,320px);height:auto;max-width:none;margin-top:-.2em;color:var(--stt-body-ink);overflow:visible}' +
  '.stt-sign.stt-sign-compact{width:clamp(76px,7.5cqw,104px);margin:.3em 0 .1em;color:#ffffff}' +
  '.stt-sign path{fill:none;stroke:currentColor;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:var(--l,1200) var(--l,1200);stroke-dashoffset:var(--l,1200)}' +
  '.stt-sign.stt-sign-compact path{stroke-width:3.4}' +
  '.stt.is-signed .stt-sign path{transition:stroke-dashoffset var(--d,1s) cubic-bezier(.55,.1,.35,1) var(--w,0s);stroke-dashoffset:0}' +
  '.stt-sign-text{display:block;font-family:var(--stt-script);font-size:clamp(24px,3.2cqw,44px);line-height:1.15;padding:0 .2em;clip-path:inset(-20% 100% -20% 0);transition:clip-path 1.6s cubic-bezier(.55,.1,.35,1)}' +
  '.stt.is-signed .stt-sign-text{clip-path:inset(-20% -10% -20% 0)}' +
  '.stt-letter{position:absolute;z-index:1;left:50%;bottom:calc(100% - var(--tuck));--tuck:clamp(20px,2.6cqw,36px);width:min(620px,calc(100% - 32px));height:calc(var(--r) * 2.46 - var(--r) * .14 + var(--tuck));transform:translate(-50%,calc(var(--r) * 1.2));transition:transform .7s ' +
  EASE +
  ';background:#FFFFFF;color:var(--stt-ink);border:1px solid #E6E6E6;border-radius:4px 4px 0 0;padding:clamp(10px,1.3cqw,18px) clamp(16px,2.4cqw,32px) calc(var(--tuck) + 6px);display:flex;flex-direction:column;justify-content:center;gap:clamp(4px,.6cqw,8px);overflow:hidden}' +
  '.stt-letter::before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(transparent 0 calc(1.7em - 1px),rgba(10,10,10,.06) calc(1.7em - 1px) 1.7em);opacity:.9}' +
  '.stt-letter::after{content:"";position:absolute;inset:0;pointer-events:none;background-image:' +
  GRAIN +
  ';background-size:220px;opacity:calc(var(--stt-grain) * .7);mix-blend-mode:soft-light}' +
  '.stt.is-open .stt-letter{transform:translate(-50%,0);transition:transform .9s .3s ' +
  EASE +
  '}' +
  '.stt-letter>*{position:relative;z-index:1}' +
  '.stt-letter>.stt-stamp{position:absolute;right:clamp(12px,2cqw,28px);top:clamp(10px,1.6cqw,22px);width:clamp(68px,8cqw,102px);height:auto;max-width:none;overflow:visible;color:var(--stt-ink);opacity:.38;transform:rotate(-9deg);fill:none;stroke:currentColor;stroke-width:1.4}' +
  '.stt-stamp text{fill:currentColor;stroke:none;font-family:var(--stt-sans);font-size:6.5px;font-weight:600;letter-spacing:.04em;text-anchor:middle}' +
  '.stt-note-k{font-size:clamp(10px,.95cqw,12px);letter-spacing:.14em;text-transform:uppercase;color:#4A4A4A;font-weight:600}' +
  '.stt-note-t{font-family:var(--stt-display);font-size:clamp(14px,1.45cqw,19px);line-height:1.25;letter-spacing:-.02em;max-width:28em;padding-right:clamp(84px,9.5cqw,118px)}' +
  '.stt-note-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;font-size:clamp(11px,1.05cqw,13px)}' +
  '.stt-cta{display:inline-flex;align-items:center;gap:.45em;padding:.42em 1em;border-radius:99px;background:var(--stt-ink);color:var(--stt-paper);font-weight:500;transition:background .3s,transform .3s ' +
  EASE +
  '}' +
  '.stt-cta:hover{background:var(--stt-accent);transform:translateY(-1px)}' +
  '.stt-cta svg{width:.9em;height:.9em;max-width:none;transition:transform .3s ' +
  EASE +
  '}' +
  '.stt-cta:hover svg{transform:translate(2px,-2px)}' +
  '.stt-ghost{font-weight:500;opacity:.75;text-decoration:underline;text-underline-offset:3px;transition:opacity .2s}' +
  '.stt-ghost:hover{opacity:1}' +
  '.stt-cord{position:absolute;left:0;top:0;z-index:5;overflow:visible;max-width:none;pointer-events:none}' +
  '.stt-cord path{fill:none;stroke-linecap:round;stroke-linejoin:round}' +
  '.stt-cord .stt-hit{stroke:transparent;stroke-width:22px;pointer-events:none;cursor:grab;touch-action:none}' +
  '.stt-cord.is-loose .stt-hit{pointer-events:stroke}' +
  '.stt-cord.is-drag .stt-hit{cursor:grabbing}' +
  '@container (max-width: 640px){' +
  '.stt-frame{--r:36px;min-height:auto}' +
  '.stt.is-open .stt-body{margin-top:clamp(56px,15cqw,74px)}' +
  '.stt-letter{height:auto;min-height:auto;max-height:none;padding:12px 16px calc(var(--tuck) + 4px);gap:5px}' +
  '.stt-content{grid-template-columns:1fr;align-items:start;gap:18px;padding:10px 16px 84px}' +
  '.stt-social-row{gap:10px}' +
  '.stt-social-btn{width:38px;height:38px}' +
  '.stt-social-btn svg{width:18px;height:18px}' +
  '.stt-regards{align-items:flex-start;padding-right:0}' +
  '.stt-regards-t{margin-right:0}' +
  '.stt-note-t{font-size:13px;line-height:1.35;padding-right:0}' +
  '.stt-letter>.stt-stamp{display:none}' +
  '.stt-meta span:nth-child(2){display:none}' +
  '}' +
  '@media (prefers-reduced-motion: reduce){' +
  '.stt *,.stt *::before{transition-duration:.01s !important;transition-delay:0s !important}' +
  '.stt-ch,.stt-meta span{transform:none}' +
  '}';

const useSignatureLengths = (ref: React.RefObject<SVGSVGElement | null>, key: string) =>
  React.useEffect(() => {
    const paths = ref.current ? Array.from(ref.current.querySelectorAll('path')) : [];
    let at = 0;
    paths.forEach((p) => {
      const l = typeof p.getTotalLength === 'function' ? Math.ceil(p.getTotalLength()) + 2 : 300;
      const d = Math.max(0.14, l / 620);
      p.style.setProperty('--l', String(l));
      p.style.setProperty('--d', d.toFixed(2) + 's');
      p.style.setProperty('--w', at.toFixed(2) + 's');
      at += d + 0.06;
    });
  }, [ref, key]);

function ButtonFace({ uid, accent }: { uid: string; accent: string }) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
      <defs>
        <filter id={uid + 'p'} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="3" seed="7" result="n" />
          <feDiffuseLighting in="n" surfaceScale="1.4" diffuseConstant="1.05" lightingColor="#fff" result="l">
            <feDistantLight azimuth="235" elevation="56" />
          </feDiffuseLighting>
          <feComposite in="l" in2="SourceGraphic" operator="arithmetic" k1="0.62" k2="0" k3="0.44" k4="0" result="m" />
          <feComposite in="m" in2="SourceAlpha" operator="in" />
        </filter>
        <linearGradient id={uid + 'm'} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E6E6E6" />
          <stop offset=".3" stopColor="#8A8A8A" />
          <stop offset=".55" stopColor="#141414" />
          <stop offset=".8" stopColor="#CFCFCF" />
          <stop offset="1" stopColor="#262626" />
        </linearGradient>
        <linearGradient id={uid + 'n'} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#CFCFCF" />
          <stop offset=".45" stopColor="#4A4A4A" />
          <stop offset="1" stopColor="#0A0A0A" />
        </linearGradient>
        <mask id={uid + 'h'}>
          <rect x="-100" y="-100" width="200" height="200" fill="#fff" />
          <circle r="12.5" fill="#000" />
        </mask>
      </defs>
      <g mask={'url(#' + uid + 'h)'}>
        <circle r="95" fill={accent} filter={'url(#' + uid + 'p)'} />
        <circle r="33" fill="none" stroke="rgba(0,0,0,.22)" strokeWidth="3.5" />
        <circle r="35.5" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="1.5" />
        <circle r="26" fill={'url(#' + uid + 'm)'} />
        <circle r="26" fill="none" stroke="rgba(0,0,0,.5)" strokeWidth="1" />
        <circle r="18.5" fill={'url(#' + uid + 'n)'} />
        <circle r="13" fill="none" stroke="#0A0A0A" strokeWidth="2.2" />
      </g>
    </svg>
  );
}

function ButtonGloss({ uid }: { uid: string }) {
  return (
    <svg className="stt-gloss" viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={uid + 'g'} cx=".32" cy=".26" r=".85">
          <stop offset="0" stopColor="#fff" stopOpacity=".24" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".24" />
        </radialGradient>
        <mask id={uid + 'k'}>
          <rect x="-100" y="-100" width="200" height="200" fill="#fff" />
          <circle r="12.5" fill="#000" />
        </mask>
      </defs>
      <g mask={'url(#' + uid + 'k)'}>
        <circle r="95" fill={'url(#' + uid + 'g)'} />
        <circle r="94" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth="1.4" />
        <path
          d="M-17 -12A21 21 0 0 1 -3 -21"
          fill="none"
          stroke="rgba(255,255,255,.85)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M14 15A21 21 0 0 1 3 21"
          fill="none"
          stroke="rgba(255,255,255,.35)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function SocialIcon({ kind }: { kind: SocialIconKind }) {
  switch (kind) {
    case 'email':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.1-5.1A8.5 8.5 0 1 1 21 11.5Z" />
          <path d="M9.5 9.2c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.4.5c-.1.2-.1.4 0 .6.4.8 1.2 1.6 2 2 .2.1.4.1.6 0l.5-.4c.2-.1.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3 0 .5-.5.7-.6.3-1.8.4-3.3-.2-1.8-.8-3.4-2.4-4.2-4.2-.6-1.5-.5-2.7-.2-3.3Z" />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
          <path d="M9 18c-4.51 2-5-2-7-2" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect x="2" y="9" width="4" height="12" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 4l11.7 16h4.3L8.3 4H4z" />
          <path d="M4 20l6.8-6.8M13.2 10.8L20 4" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="4" />
          <path d="m10 9 5 3-5 3V9z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );
    case 'globe':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
  }
}

const SEGMENTS = 96;

export default function StringTieFooter({
  meta = DEFAULT_META,
  title = 'Thank',
  titleAccent = 'You',
  tapes = DEFAULT_TAPES,
  email = 'hello@dwiscript.my.id',
  phone,
  links = DEFAULT_LINKS,
  regards = 'Warm Regards,',
  signature = DEFAULT_SIGNATURE,
  signatureText,
  signatureLabel = 'Signed, M. Dwi Cahya Winantio',
  note = DEFAULT_NOTE,
  copiedLabel = 'Copied',
  height = '100svh',
  paper = '#FAFAFA',
  ink = '#0A0A0A',
  bodyInk = '#FAFAFA',
  accent = '#262626',
  cord = '#8A8A8A',
  fontDisplay = "'Inter Tight', ui-sans-serif, system-ui, sans-serif",
  fontSans = "'Inter', ui-sans-serif, system-ui, sans-serif",
  fontScript = "'Snell Roundhand', 'Segoe Script', 'Brush Script MT', 'Apple Chancery', cursive",
  grain = 0.45,
  defaultOpen = false,
  onToggle,
  showSilk = true,
  className = '',
}: StringTieFooterProps) {
  const uid = 'stt' + React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const rootRef = React.useRef<HTMLElement>(null);
  const frameRef = React.useRef<HTMLDivElement>(null);
  const topRef = React.useRef<HTMLButtonElement>(null);
  const botRef = React.useRef<HTMLButtonElement>(null);
  const spinTopRef = React.useRef<HTMLSpanElement>(null);
  const spinBotRef = React.useRef<HTMLSpanElement>(null);
  const flapRef = React.useRef<HTMLDivElement>(null);
  const letterRef = React.useRef<HTMLDivElement>(null);
  const cordRef = React.useRef<SVGSVGElement>(null);
  const shadowRef = React.useRef<SVGPathElement>(null);
  const bodyRef = React.useRef<SVGPathElement>(null);
  const twistRef = React.useRef<SVGPathElement>(null);
  const hitRef = React.useRef<SVGPathElement>(null);
  const tipRef = React.useRef<SVGLineElement>(null);
  const signRef = React.useRef<SVGSVGElement>(null);

  const [seen, setSeen] = React.useState(false);
  const [open, setOpen] = React.useState(defaultOpen);
  const [signed, setSigned] = React.useState(false);
  const [copied, setCopied] = React.useState(0);
  const [loose, setLoose] = React.useState(true);

  const sim = React.useRef({
    rope: null as Rope | null,
    tied: [] as Pt[],
    rest: [] as Pt[],
    w: 0,
    h: 0,
    scale: 1,
    cordW: 3,
    wind: 0,
    intent: (defaultOpen ? 'open' : 'sealed') as 'open' | 'sealed',
    fast: false,
    attract: 0.05,
    drag: null as { i: number; x: number; y: number; id: number } | null,
    seenAt: 0,
    holdUntil: 0,
    acc: 0,
    last: 0,
    raf: 0,
    visible: false,
    reduced: false,
    loose: true,
    signed: false,
    open: defaultOpen,
    ptr: null as { x: number; y: number; vx: number; vy: number } | null,
  });

  useSignatureLengths(signRef, signature.join('|'));

  const draw = React.useCallback(() => {
    const s = sim.current;
    const r = s.rope;
    if (!r) return;
    const d = smoothPath(r.x, r.y);
    shadowRef.current?.setAttribute('d', d);
    bodyRef.current?.setAttribute('d', d);
    twistRef.current?.setAttribute('d', d);
    hitRef.current?.setAttribute('d', d);
    const n = r.x.length;
    const tip = tipRef.current;
    if (tip && n > 2) {
      const ex = r.x[n - 1];
      const ey = r.y[n - 1];
      const dx = ex - r.x[n - 3];
      const dy = ey - r.y[n - 3];
      const l = Math.hypot(dx, dy) || 1;
      const len = s.cordW * 3.4;
      tip.setAttribute('x1', String(round(ex - (dx / l) * len)));
      tip.setAttribute('y1', String(round(ey - (dy / l) * len)));
      tip.setAttribute('x2', String(round(ex)));
      tip.setAttribute('y2', String(round(ey)));
    }
    const w = s.cordW;
    bodyRef.current?.setAttribute('stroke-width', String(w));
    shadowRef.current?.setAttribute('stroke-width', String(w + 1.2));
    twistRef.current?.setAttribute('stroke-width', String(round(w * 0.42)));
    twistRef.current?.setAttribute(
      'stroke-dasharray',
      round(w * 0.9) + ' ' + round(w * 1.25)
    );
    tip?.setAttribute('stroke-width', String(round(w * 1.55)));
  }, []);

  const measure = React.useCallback(() => {
    const root = rootRef.current;
    const frame = frameRef.current;
    const t = topRef.current;
    const b = botRef.current;
    const flap = flapRef.current;
    if (!root || !frame || !t || !b || !flap) return;
    const s = sim.current;
    const rr = root.getBoundingClientRect();
    const scale = root.offsetWidth ? rr.width / root.offsetWidth : 1;
    s.scale = scale || 1;
    const local = (el: Element): Pt => {
      const q = el.getBoundingClientRect();
      return {
        x: (q.left + q.width / 2 - rr.left) / s.scale,
        y: (q.top + q.height / 2 - rr.top) / s.scale,
      };
    };
    const top = local(t);
    const bottom = local(b);
    const r = t.offsetWidth / 2;
    s.w = root.offsetWidth;
    s.h = root.offsetHeight;
    s.cordW = Math.max(2.2, Math.min(3.6, r * 0.036));
    const seam = flap.offsetHeight;
    const tiedRaw = tiePath(top, bottom, r * 0.4, r * 0.95);
    const L = polyLength(tiedRaw);
    s.tied = resample(tiedRaw, SEGMENTS);
    const pad = Math.max(10, r * 0.2);
    const box = { left: pad, top: seam + pad, right: s.w - pad, bottom: s.h - pad };
    const narrow = s.w < 640;
    s.rest = resample(
      restPath(bottom, L, r * (narrow ? 0.58 : 0.66), box, narrow ? 1.5 : 1.4, 2),
      SEGMENTS
    );
    const cordEl = cordRef.current;
    if (cordEl) {
      cordEl.setAttribute('viewBox', '0 0 ' + s.w + ' ' + s.h);
      cordEl.setAttribute('width', String(s.w));
      cordEl.setAttribute('height', String(s.h));
    }
    if (!s.rope || s.rope.x.length !== s.tied.length) {
      s.rope = makeRope(s.wind > 0.5 ? s.tied : s.rest);
    } else {
      s.rope.seg = L / SEGMENTS;
      const k = Math.floor(s.wind * (SEGMENTS + 1));
      for (let i = 0; i < s.rope.x.length; i++) {
        const q = i < k ? s.tied[i] : s.rest[i];
        s.rope.x[i] = s.rope.px[i] = q.x;
        s.rope.y[i] = s.rope.py[i] = q.y;
      }
    }
    draw();
  }, [draw]);

  const tickRef = React.useRef<(now: number) => void>(() => {});

  const tick = React.useCallback(
    (now: number) => {
      const s = sim.current;
      s.raf = 0;
      const root = rootRef.current;
      if (!root || !s.rope) return;
      const dt = Math.min(0.05, s.last ? (now - s.last) / 1000 : 0.016);
      s.last = now;

      const rect = root.getBoundingClientRect();
      const p = scrollProgress(rect.top, rect.height, window.innerHeight);
      const started = s.seenAt > 0 && now - s.seenAt > (s.reduced ? 0 : 900);
      const target = s.intent === 'sealed' && started && now >= s.holdUntil ? p : 0;
      s.wind = s.reduced ? target : stepWind(s.wind, target, dt, s.fast ? 1.5 : 0.85);
      if (s.wind === target) s.fast = false;
      const locked = s.wind * (SEGMENTS + 1);

      if (spinTopRef.current) {
        spinTopRef.current.style.transform = 'rotate(' + round(s.wind * 540) + 'deg)';
      }
      if (spinBotRef.current) {
        spinBotRef.current.style.transform = 'rotate(' + round(s.wind * -200) + 'deg)';
      }

      if (s.reduced) {
        const k = Math.floor(locked);
        for (let i = 0; i < s.rope.x.length; i++) {
          const q = i < Math.max(1, k) ? s.tied[i] : s.rest[i];
          s.rope.x[i] = s.rope.px[i] = q.x;
          s.rope.y[i] = s.rope.py[i] = q.y;
        }
      } else {
        s.acc += dt;
        while (s.acc >= 1 / 60) {
          s.acc -= 1 / 60;
          const ptr = s.ptr;
          if (ptr && !s.drag) {
            const reach = 46;
            for (let i = Math.max(1, Math.floor(locked)); i < s.rope.x.length; i++) {
              const dx = s.rope.x[i] - ptr.x;
              const dy = s.rope.y[i] - ptr.y;
              const d2 = dx * dx + dy * dy;
              if (d2 < reach * reach) {
                const f = (1 - Math.sqrt(d2) / reach) * 0.22;
                s.rope.x[i] += ptr.vx * f;
                s.rope.y[i] += ptr.vy * f;
              }
            }
            ptr.vx *= 0.6;
            ptr.vy *= 0.6;
          }
          stepRope(s.rope, s.tied, s.rest, locked, s.attract, s.drag);
        }
      }
      draw();

      const isLoose = locked < SEGMENTS * 0.98;
      if (isLoose !== s.loose) {
        s.loose = isLoose;
        setLoose(isLoose);
      }
      if (!s.signed && s.wind > 0.985) {
        s.signed = true;
        setSigned(true);
      }
      if (s.intent === 'open' && s.wind < 0.015 && !s.open) {
        s.open = true;
        setOpen(true);
      }
      if (s.visible) s.raf = requestAnimationFrame((t) => tickRef.current(t));
    },
    [draw]
  );

  React.useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  const wake = React.useCallback(() => {
    const s = sim.current;
    if (!s.raf && s.visible) {
      s.last = 0;
      s.raf = requestAnimationFrame(tick);
    }
  }, [tick]);

  React.useEffect(() => {
    const s = sim.current;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    s.reduced = !!mq?.matches;
    const onMq = () => {
      s.reduced = !!mq?.matches;
    };
    mq?.addEventListener?.('change', onMq);

    measure();
    const root = rootRef.current;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measure()) : null;
    if (root) ro?.observe(root);
    document.fonts?.ready?.then(() => measure()).catch(() => {});

    let io: IntersectionObserver | null = null;
    if (root && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const on = entries.some((e) => e.isIntersecting);
          s.visible = on;
          if (on && !s.seenAt) {
            s.seenAt = performance.now();
            setSeen(true);
          }
          if (on) wake();
        },
        { threshold: 0.12 }
      );
      io.observe(root);
    } else {
      s.visible = true;
      s.seenAt = performance.now();
      setSeen(true);
      wake();
    }
    return () => {
      io?.disconnect();
      ro?.disconnect();
      mq?.removeEventListener?.('change', onMq);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.visible = false;
    };
  }, [measure, wake]);

  React.useEffect(() => {
    const el = letterRef.current;
    if (!el) return;
    if (open) el.removeAttribute('inert');
    else el.setAttribute('inert', '');
  }, [open]);

  React.useEffect(() => {
    if (!copied) return undefined;
    const id = window.setTimeout(() => setCopied(0), 2200);
    return () => clearTimeout(id);
  }, [copied]);

  const toggle = (want?: boolean) => {
    const s = sim.current;
    const next = want ?? s.intent === 'sealed';
    if (next === (s.intent === 'open')) return;
    s.fast = true;
    s.attract = 0.05;
    s.drag = null;
    onToggle?.(next);
    if (next) {
      s.intent = 'open';
    } else {
      s.open = false;
      s.intent = 'sealed';
      s.holdUntil = performance.now() + (s.reduced ? 0 : 650);
      setOpen(false);
    }
    wake();
  };

  const copy = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopied((c) => c + 1);
    } catch {
      window.location.href = 'mailto:' + email;
    }
  };

  const toLocal = (e: React.PointerEvent) => {
    const rr = rootRef.current!.getBoundingClientRect();
    const s = sim.current;
    return { x: (e.clientX - rr.left) / s.scale, y: (e.clientY - rr.top) / s.scale };
  };

  const onCordDown = (e: React.PointerEvent<SVGPathElement>) => {
    const s = sim.current;
    if (!s.rope) return;
    const p = toLocal(e);
    const i = nearestFree(s.rope, p.x, p.y, s.wind * (SEGMENTS + 1), 30);
    if (i < 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    s.drag = { i, x: p.x, y: p.y, id: e.pointerId };
    s.attract = 0;
    cordRef.current?.classList.add('is-drag');
    wake();
  };

  const onCordMove = (e: React.PointerEvent<SVGPathElement>) => {
    const s = sim.current;
    if (!s.drag || s.drag.id !== e.pointerId) return;
    const p = toLocal(e);
    s.drag.x = Math.min(s.w - 4, Math.max(4, p.x));
    s.drag.y = Math.min(s.h - 4, Math.max(4, p.y));
  };

  const onCordUp = (e: React.PointerEvent<SVGPathElement>) => {
    const s = sim.current;
    if (!s.drag || s.drag.id !== e.pointerId) return;
    s.drag = null;
    cordRef.current?.classList.remove('is-drag');
  };

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const s = sim.current;
    const p = toLocal(e);
    const prev = s.ptr;
    const cap = (v: number) => Math.max(-14, Math.min(14, v));
    s.ptr = {
      x: p.x,
      y: p.y,
      vx: prev ? cap(p.x - prev.x) : 0,
      vy: prev ? cap(p.y - prev.y) : 0,
    };
  };

  const style = {
    '--stt-paper': paper,
    '--stt-ink': ink,
    '--stt-body-ink': bodyInk,
    '--stt-accent': accent,
    '--stt-display': fontDisplay,
    '--stt-sans': fontSans,
    '--stt-script': fontScript,
    '--stt-grain': String(grain),
    '--stt-h': height,
  } as React.CSSProperties;

  let ci = 0;
  const letters = (word: string) =>
    [...word].map((c, i) => (
      <span key={i} className="stt-ch" style={{ '--i': ci++ } as React.CSSProperties}>
        {c === ' ' ? ' ' : c}
      </span>
    ));

  const mailHref = email ? 'mailto:' + email : undefined;
  const ctaHref = note.ctaHref || mailHref;
  const external = (href: string) => /^https?:/.test(href);
  const heading = [title, titleAccent].filter(Boolean).join(' ');

  return (
    <footer
      ref={rootRef}
      className={
        'dark-surface stt' +
        (seen ? ' is-in' : '') +
        (open ? ' is-open' : '') +
        (signed ? ' is-signed' : '') +
        (className ? ' ' + className : '')
      }
      style={style}
      onPointerMove={onMove}
      onPointerLeave={() => {
        sim.current.ptr = null;
      }}
    >
      <style>{CSS}</style>
      <div ref={frameRef} className="stt-frame">
        <div className="stt-flapwrap">
          <div ref={flapRef} className="stt-flap">
            {showSilk && <SilkBackground />}
            {meta.length > 0 && (
              <div className="stt-meta">
                {meta.slice(0, 3).map((m, i) => (
                  <span key={i}>({m})</span>
                ))}
              </div>
            )}
            <div className="stt-head">
              <h2 className="stt-title">
                <span className="stt-sr">{heading}</span>
                <span aria-hidden="true">
                  {letters(title)}
                  {titleAccent && (
                    <>
                      {' '}
                      <em>{letters(titleAccent)}</em>
                    </>
                  )}
                </span>
              </h2>
              {tapes.length > 0 && (
                <p className="stt-tapes">
                  {tapes.slice(0, 2).map((t, i) => (
                    <React.Fragment key={i}>
                      <span className={'stt-tape ' + (i ? 'stt-tape-b' : 'stt-tape-a')}>
                        <span>{t}</span>
                      </span>
                      {i === 0 && tapes.length > 1 && <span className="stt-sr"> </span>}
                    </React.Fragment>
                  ))}
                </p>
              )}
            </div>
            <div className="stt-dock">
              <button
                ref={topRef}
                type="button"
                className="stt-btn stt-btn-top"
                onClick={() => toggle(true)}
                aria-label="Untie the envelope"
                aria-controls={uid + 'note'}
                aria-expanded={open}
                tabIndex={open ? -1 : 0}
                aria-hidden={open || undefined}
              >
                <span ref={spinTopRef} className="stt-spin">
                  <ButtonFace uid={uid + 't'} accent={accent} />
                </span>
                <ButtonGloss uid={uid + 't'} />
              </button>
            </div>
            <div className="stt-crease" aria-hidden="true" />
          </div>
        </div>

        <div className="stt-body">
          <div ref={letterRef} id={uid + 'note'} className="stt-letter" role="region" aria-label="Note">
            <svg className="stt-stamp" viewBox="0 0 150 64" aria-hidden="true" focusable="false">
              <circle cx="32" cy="32" r="26" />
              <circle cx="32" cy="32" r="20.5" />
              <text x="32" y="34.5" textLength="30" lengthAdjust="spacingAndGlyphs">
                {meta[1] || '2026'}
              </text>
              <path d="M66 18q10-5 20 0t20 0 20 0 20 0M66 28q10-5 20 0t20 0 20 0 20 0M66 38q10-5 20 0t20 0 20 0 20 0M66 48q10-5 20 0t20 0 20 0 20 0" />
            </svg>
            {note.kicker && <p className="stt-note-k">{note.kicker}</p>}
            {note.text && <p className="stt-note-t">{note.text}</p>}
            <div className="stt-note-row">
              {ctaHref && (
                <a className="stt-cta" href={ctaHref}>
                  <span>{note.cta || 'Write to me'}</span>
                  <ArrowUpRight aria-hidden="true" />
                </a>
              )}
              <button type="button" className="stt-ghost" onClick={() => toggle(false)}>
                Tie it back up
              </button>
            </div>
          </div>
          <div className="stt-panel" aria-hidden="true" />
          <div className="stt-dock-b">
            <button
              ref={botRef}
              type="button"
              className="stt-btn"
              onClick={() => toggle()}
              aria-label={open ? 'Tie the envelope back up' : 'Untie the envelope'}
              aria-controls={uid + 'note'}
              aria-expanded={open}
            >
              <span ref={spinBotRef} className="stt-spin">
                <ButtonFace uid={uid + 'b'} accent={accent} />
              </span>
              <ButtonGloss uid={uid + 'b'} />
            </button>
          </div>

          <div className="stt-content">
            <div className="stt-contacts">
              {email && (
                <div>
                  <span className="stt-k">Email</span>
                  <button type="button" className="stt-v" onClick={copy} title="Copy email address">
                    {email}
                    <span className={'stt-copied' + (copied ? ' is-on' : '')} aria-hidden="true">
                      {copiedLabel}
                    </span>
                  </button>
                  <span className="stt-sr" role="status">
                    {copied ? 'Email address copied' : ''}
                  </span>
                </div>
              )}
              {phone && (
                <div>
                  <span className="stt-k">Phone</span>
                  <a className="stt-v" href={'tel:' + phone.replace(/[^\d+]/g, '')}>
                    {phone}
                  </a>
                </div>
              )}
              {links.length > 0 && (
                <nav
                  className={links.some((l) => l.icon) ? 'stt-social-row' : 'stt-links'}
                  aria-label="Social links"
                >
                  {links.map((l, i) =>
                    l.icon ? (
                      <a
                        key={i}
                        className="stt-social-btn"
                        href={l.href || '#'}
                        aria-label={l.label}
                        title={l.label}
                        target={external(l.href) ? '_blank' : undefined}
                        rel={external(l.href) ? 'noopener noreferrer' : undefined}
                        onClick={(e) => {
                          if (!l.href || l.href === '#') e.preventDefault();
                        }}
                      >
                        <SocialIcon kind={l.icon} />
                      </a>
                    ) : (
                      <a
                        key={i}
                        className="stt-link"
                        href={l.href || '#'}
                        target={external(l.href) ? '_blank' : undefined}
                        rel={external(l.href) ? 'noopener noreferrer' : undefined}
                        onClick={(e) => {
                          if (!l.href || l.href === '#') e.preventDefault();
                        }}
                      >
                        <span>{l.label}</span>
                        <ArrowUpRight aria-hidden="true" />
                      </a>
                    )
                  )}
                </nav>
              )}
            </div>

            {(regards || signature.length > 0 || signatureText) && (
              <div className="stt-regards">
                {regards && <p className="stt-regards-t">{regards}</p>}
                {signature.length > 0 && (
                  <svg
                    ref={signRef}
                    className={'stt-sign' + (signatureText ? ' stt-sign-compact' : '')}
                    viewBox="0 0 320 140"
                    role={signatureText ? undefined : 'img'}
                    aria-hidden={signatureText ? true : undefined}
                    aria-label={signatureText ? undefined : signatureLabel}
                  >
                    {signature.map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                  </svg>
                )}
                {signatureText && (
                  <span className="stt-sign-text" role="img" aria-label={signatureLabel}>
                    {signatureText}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <svg
        ref={cordRef}
        className={'stt-cord' + (loose ? ' is-loose' : '')}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <filter id={uid + 's'} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
        </defs>
        <path
          ref={shadowRef}
          stroke="rgba(0,0,0,.32)"
          transform="translate(1.2 2.6)"
          filter={'url(#' + uid + 's)'}
        />
        <path ref={bodyRef} stroke={cord} />
        <path ref={twistRef} stroke="rgba(255,255,255,.2)" />
        <line ref={tipRef} stroke="#CFCFCF" strokeLinecap="round" />
        <path
          ref={hitRef}
          className="stt-hit"
          onPointerDown={onCordDown}
          onPointerMove={onCordMove}
          onPointerUp={onCordUp}
          onPointerCancel={onCordUp}
        />
      </svg>
    </footer>
  );
}
