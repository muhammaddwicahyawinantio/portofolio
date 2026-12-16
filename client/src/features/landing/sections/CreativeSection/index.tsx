import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import { getLocalized } from '../../../../lib/i18n.js';
import { gsap, requestScrollTriggerRefresh, ScrollTrigger, useGSAP } from '../../../../lib/gsap.js';
import { getLenisInstance, setSmoothScrollPaused } from '../../../../lib/useLenis.js';
import { EASINGS, MEDIA_QUERIES } from '../../../../constants/motion.js';
import { useCreativeItems } from '../../api.js';
import { usePublicAssets3D } from '../../../three-d/api.js';
import { categoryToSlug } from '../../../three-d/config/categories.js';
import { resolveApiUrl } from '../../../../lib/absolutize.js';
import { DEFAULT_CREATIVE_ITEMS, type CreativeItemData } from './creativeItems.js';
import { ExposureCarousel, type ExposureCursorState } from './ExposureCarousel.jsx';
import { SilkBackground } from '../../../../components/ui/SilkBackground.jsx';

const CX_CSS = `
  @keyframes cx-rise{from{transform:translateY(105%)}}
  .cx{position:relative;z-index:10;height:115svh;min-height:680px;overflow:hidden;background:#fafafa;color:#0a0a0a;font-family:"Inter",system-ui,sans-serif;--mono:"JetBrains Mono",ui-monospace,Menlo,monospace;display:flex;flex-direction:column;justify-content:center}
  .cx-parallax{position:relative;z-index:1;width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;will-change:transform}
  .cx-head{position:absolute;z-index:3;top:clamp(84px,10vh,116px);left:0;right:0;padding:0 clamp(20px,6vw,96px);display:flex;justify-content:center;pointer-events:none}
  .cx-h{margin:0;font-size:clamp(30px,3.2vw,48px);font-weight:800;letter-spacing:-.04em;line-height:1;text-align:center;white-space:nowrap;will-change:transform}
  .cx-stage{position:relative;width:100%;height:clamp(420px,62svh,580px);margin-top:clamp(48px,6vh,72px);outline:none;user-select:none;container-type:size}
  @media (max-width:719px){
    .cx{height:auto;min-height:92svh;padding:88px 0 44px}
    .cx-head{position:relative;top:auto;padding:0 20px;margin-bottom:14px;justify-content:center}
    .cx-h{font-size:clamp(22px,6vw,30px);text-align:center}
    .cx-stage{height:clamp(280px,42svh,350px);margin-top:8px}
    .cx-t{font-size:clamp(22px,6vw,28px)}
  }
  .cx-stage canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:pan-y}
  .cx-stage canvas:active{cursor:grabbing}
  .cx-cap{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 24px;pointer-events:none;visibility:hidden}
  .entered .cx-cap{visibility:visible}
  .cx-cap .clip{overflow:hidden;padding-bottom:.08em}
  .cx-cap .clip span{display:block}
  .cx-t{font-size:var(--t,36px);font-weight:500;letter-spacing:-.03em;line-height:.95}
  .cx-s{margin-top:6px;font:400 12px var(--mono);letter-spacing:.1em;text-transform:uppercase;color:#777}
  .cx-link{pointer-events:auto;margin-top:10px;display:inline-flex;gap:8px;align-items:center;font:500 13px var(--mono);color:#0a0a0a;text-decoration:none;padding:6px 2px;border-bottom:1px solid #0a0a0a}
  .cx-link:focus-visible{outline:2px solid #0a0a0a;outline-offset:4px}
  .cx-link svg{transition:transform .5s cubic-bezier(.16,1,.3,1)}
  .cx-link:hover svg{transform:translate(3px,-3px)}
  .cx-cursor{position:fixed;left:0;top:0;z-index:50;pointer-events:none;will-change:transform}
  .cx-cursor b{display:block;transform:translate(-50%,-50%) scale(0);padding:11px 18px;border-radius:999px;background:#0a0a0a;color:#fff;font:500 12px var(--mono);letter-spacing:.1em;white-space:nowrap;box-shadow:0 0 0 1px rgba(255,255,255,.55);transition:transform .45s cubic-bezier(.16,1,.3,1)}
  .cx-cursor.on b{transform:translate(-50%,-50%) scale(1)}
  .cx-go{position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:#0a0a0a;color:#fff;font:500 14px var(--mono);letter-spacing:.14em;text-align:center;line-height:2;clip-path:circle(0 at var(--x,50%) var(--y,50%));pointer-events:none;transition:clip-path .85s cubic-bezier(.7,0,.2,1)}
  .cx-go.on{clip-path:circle(150vmax at var(--x,50%) var(--y,50%));pointer-events:auto}
  .plain .cx-stage canvas,.plain .cx-cap,.plain .cx-cursor{display:none}
  .cx-row{position:absolute;inset:0;display:none;align-items:center;gap:16px;padding:16px 12vw;overflow-x:auto;scroll-snap-type:x mandatory}
  .plain .cx-row{display:flex}
  .cx-row a{flex:none;width:min(74vw,24rem);scroll-snap-align:center;color:inherit;text-decoration:none;font-weight:500}
  .cx-row img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:6px;margin-bottom:10px}
`;

export function CreativeSection() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const creativeQuery = useCreativeItems();
  const assets3DQuery = usePublicAssets3D();

  const items = useMemo<CreativeItemData[]>(() => {
    const legacySlugs = new Set(['pixel-runner', 'block-stacker', 'dodge', 'vector-dodge']);
    const apiItems = (creativeQuery.data ?? []).filter((it) => !legacySlugs.has(it.slug));
    const assets3D = assets3DQuery.data ?? [];

    const fallbackThumbBySlug: Record<string, string> = {
      'sniper-scope': '/rive-game/thumbnail-snipergame.png',
      'studio-run': '/rive-game/thumbnail-studio-run.png',
      'the-brave-knight': '/rive-game/thumbnail-the-brave-knight.png',
    };

    const mappedCreative: CreativeItemData[] =
      apiItems.length > 0
        ? apiItems.map((it) => ({
            title: getLocalized(it.title, i18n.language),
            kind: it.kind === '3d' ? '3D' : 'GAME',
            caption:
              getLocalized(it.summary, i18n.language) ||
              (it.kind === '3d' ? t('home.creative.fallback3dCaption') : t('home.creative.fallbackCaption')),
            href:
              it.routePath === '/creative/3d'
                ? '/3d'
                : it.routePath === '/creative/game'
                  ? '/game'
                  : it.routePath || (it.kind === '3d' ? '/3d' : '/game'),
            src: resolveApiUrl(it.thumbnailUrl || it.coverMediaId?.url || fallbackThumbBySlug[it.slug] || ''),
          }))
        : DEFAULT_CREATIVE_ITEMS;

    if (assets3D.length === 0) {
      return mappedCreative;
    }

    const gameItems = mappedCreative.filter((it) => it.kind === 'GAME');
    const threeDItems: CreativeItemData[] = assets3D.map((asset) => ({
      title: getLocalized(asset.title, i18n.language),
      kind: '3D',
      caption:
        getLocalized(asset.description, i18n.language) ||
        getLocalized(asset.category, i18n.language) ||
        t('home.creative.fallback3dCaption'),
      href: `/3d?tab=${categoryToSlug(getLocalized(asset.category, 'en') || 'Props')}`,
      src: resolveApiUrl(asset.posterUrl || ''),
    }));

    const interleaved: CreativeItemData[] = [];
    const maxLen = Math.max(gameItems.length, threeDItems.length);
    for (let i = 0; i < maxLen; i++) {
      if (gameItems[i]) interleaved.push(gameItems[i]);
      if (threeDItems[i]) interleaved.push(threeDItems[i]);
    }
    return interleaved;
  }, [creativeQuery.data, assets3DQuery.data, i18n.language, t]);

  const [entered, setEntered] = useState(false);
  const [active, setActive] = useState(0);
  const [fallbackUrls, setFallbackUrls] = useState<string[] | null>(null);
  const [cursor, setCursor] = useState<ExposureCursorState>({
    active: false,
    x: 0,
    y: 0,
    text: 'ENTER',
  });
  const [navOverlay, setNavOverlay] = useState<{
    on: boolean;
    x: number;
    y: number;
    href: string;
  }>({ on: false, x: 0, y: 0, href: '' });

  const sectionRef = useRef<HTMLElement | null>(null);
  const parallaxRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const capRef = useRef<HTMLDivElement | null>(null);
  const capTitleRef = useRef<HTMLSpanElement | null>(null);
  const capSubRef = useRef<HTMLSpanElement | null>(null);
  const controlsRef = useRef<{
    step: (d: number) => void;
    go: (i: number) => void;
    startEntry: () => void;
  }>({
    step: () => {},
    go: () => {},
    startEntry: () => {},
  });
  const pendingEntryRef = useRef(false);
  const navTimerRef = useRef<number | null>(null);
  const unlockScrollRef = useRef<(() => void) | null>(null);

  const unlockScroll = useCallback(() => {
    unlockScrollRef.current?.();
    unlockScrollRef.current = null;
  }, []);

  const lockScrollUntilSpread = useCallback(
    (section: HTMLElement) => {
      if (unlockScrollRef.current) return;

      const targetTop =
        typeof window !== 'undefined'
          ? Math.round(window.scrollY + section.getBoundingClientRect().top)
          : 0;

      const lenis = getLenisInstance();
      if (lenis) {
        lenis.scrollTo(section, { immediate: true, force: true });
      } else if (typeof window !== 'undefined') {
        window.scrollTo({ top: targetTop, behavior: 'auto' });
      }

      setSmoothScrollPaused(true);

      const preventScroll = (e: Event) => {
        if (e.cancelable) e.preventDefault();
      };
      const holdPosition = () => {
        if (Math.abs(window.scrollY - targetTop) > 1) {
          window.scrollTo({ top: targetTop, behavior: 'auto' });
        }
      };
      const preventScrollKeys = (e: KeyboardEvent) => {
        if (
          e.key === 'ArrowDown' ||
          e.key === 'ArrowUp' ||
          e.key === 'PageDown' ||
          e.key === 'PageUp' ||
          e.key === ' '
        ) {
          e.preventDefault();
        }
      };

      window.addEventListener('wheel', preventScroll, { passive: false });
      window.addEventListener('touchmove', preventScroll, { passive: false });
      window.addEventListener('keydown', preventScrollKeys, { passive: false });
      window.addEventListener('scroll', holdPosition, { passive: true });

      // Safety fallback above full ExposureCarousel entry (stagger + dwell + grow + spread ~4.5s)
      const safetyTimer = window.setTimeout(() => {
        unlockScroll();
      }, 6500);

      unlockScrollRef.current = () => {
        window.clearTimeout(safetyTimer);
        window.removeEventListener('wheel', preventScroll);
        window.removeEventListener('touchmove', preventScroll);
        window.removeEventListener('keydown', preventScrollKeys);
        window.removeEventListener('scroll', holdPosition);
        setSmoothScrollPaused(false);
      };
    },
    [unlockScroll]
  );

  // 1) Parallax until #creative fills viewport (top top), keeping title centered & cards hidden
  // 2) Once full-screen (once: true), auto-play title center -> top-right and start ExposureCarousel
  useGSAP(
    () => {
      const section = sectionRef.current;
      const parallax = parallaxRef.current;
      const title = titleRef.current;
      const stage = stageRef.current;
      if (!section || !title) return undefined;

      const mm = gsap.matchMedia();

      mm.add(MEDIA_QUERIES.motionOk, () => {
        const measureTitle = () => {
          if (parallax) gsap.set(parallax, { clearProps: 'transform' });
          gsap.set(title, { clearProps: 'transform' });
          const secRect = section.getBoundingClientRect();
          const titleRect = title.getBoundingClientRect();
          const startScale = Math.max(
            1.05,
            Math.min(
              secRect.width < 720 ? 1.35 : 1.55,
              (secRect.width * 0.86) / Math.max(1, titleRect.width)
            )
          );
          const dx =
            secRect.left + secRect.width / 2 - (titleRect.left + titleRect.width / 2);
          const dy =
            secRect.top + secRect.height * 0.42 - (titleRect.top + titleRect.height / 2);
          return { dx, dy, startScale };
        };

        let metrics = measureTitle();

        if (parallax) {
          gsap.fromTo(
            parallax,
            { y: -48 },
            {
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'top top',
                scrub: true,
                refreshPriority: 10,
                invalidateOnRefresh: true,
              },
            }
          );
        }

        if (stage) gsap.set(stage, { opacity: 0, y: 24 });

        const titleTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 55%',
            end: 'top top',
            scrub: 0.45,
            refreshPriority: 10,
            invalidateOnRefresh: true,
            onRefreshInit: () => {
              const saved = titleTl.progress();
              metrics = measureTitle();
              titleTl.invalidate();
              titleTl.progress(1).progress(saved);
            },
          },
        });

        titleTl.fromTo(
          title,
          {
            x: () => metrics.dx,
            y: () => metrics.dy,
            scale: () => metrics.startScale,
            transformOrigin: 'center center',
          },
          { x: 0, y: 0, scale: 1, ease: EASINGS.heavyInOut, duration: 1 },
          0
        );

        ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          once: true,
          refreshPriority: 10,
          invalidateOnRefresh: true,
          onEnter: () => {
            lockScrollUntilSpread(section);
            pendingEntryRef.current = true;
            controlsRef.current.startEntry();
            if (stage) {
              gsap.to(stage, { opacity: 1, y: 0, ease: EASINGS.heavyOut, duration: 0.55 });
            }
          },
        });
      });

      mm.add(MEDIA_QUERIES.reducedMotion, () => {
        unlockScroll();
        pendingEntryRef.current = true;
        controlsRef.current.startEntry();
        gsap.set([parallax, title, stage].filter(Boolean), { clearProps: 'transform,opacity' });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [lockScrollUntilSpread, unlockScroll] }
  );

  useEffect(() => {
    requestScrollTriggerRefresh();
    return () => {
      unlockScroll();
      if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
    };
  }, [unlockScroll]);

  const triggerRise = (node: HTMLElement | null, delay: number) => {
    if (!node) return;
    node.style.animation = 'none';
    void node.offsetWidth;
    node.style.animation = `cx-rise .8s cubic-bezier(.22,1,.36,1) ${delay}s both`;
  };

  useEffect(() => {
    if (!entered) return;
    triggerRise(capTitleRef.current, 0);
    triggerRise(capSubRef.current, 0.1);
  }, [active, entered]);

  const handleEnterItem = useCallback(
    (index: number, x: number, y: number) => {
      const it = items[index];
      if (!it) return;
      if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
      setNavOverlay({ on: true, x, y, href: it.href });
      navTimerRef.current = window.setTimeout(() => {
        navigate(it.href);
      }, 850);
    },
    [items, navigate]
  );

  const handleFallback = useCallback(
    (urls: string[]) => {
      setFallbackUrls(urls);
      unlockScroll();
    },
    [unlockScroll]
  );

  const handleRegisterControls = useCallback(
    (controls: { step: (d: number) => void; go: (i: number) => void; startEntry: () => void }) => {
      controlsRef.current = controls;
      if (pendingEntryRef.current) {
        controls.startEntry();
      }
    },
    []
  );

  const safeActive = Math.min(active, Math.max(0, items.length - 1));
  const currentItem = items[safeActive] ?? items[0];
  const isPlain = fallbackUrls !== null;

  return (
    <section
      id="creative"
      ref={sectionRef}
      aria-label="Creative Experiments"
      className={`cx${isPlain ? ' plain' : ''}`}
    >
      <style>{CX_CSS}</style>

      <SilkBackground />

      <div ref={parallaxRef} className="cx-parallax">
        <header className="cx-head">
          <h2 ref={titleRef} className="cx-h">
            {t('home.creative.title').toUpperCase()}
          </h2>
        </header>

        <div
          ref={stageRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Creative lab: game dan 3D"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') controlsRef.current.step(1);
          if (e.key === 'ArrowLeft') controlsRef.current.step(-1);
          if ((e.key === 'Enter' || e.key === ' ') && e.target === stageRef.current) {
            e.preventDefault();
            handleEnterItem(safeActive, window.innerWidth / 2, window.innerHeight / 2);
          }
        }}
        className={`cx-stage${entered ? ' entered' : ''}`}
      >
        <ExposureCarousel
          items={items}
          streak={0.7}
          gap={0.08}
          radius={6}
          autoStart={false}
          stageRef={stageRef}
          capRef={capRef}
          onSectionIn={() => {}}
          onEntered={() => {
            setEntered(true);
            unlockScroll();
          }}
          onActiveChange={setActive}
          onCursorChange={setCursor}
          onEnterItem={handleEnterItem}
          onFallback={handleFallback}
          onRegisterControls={handleRegisterControls}
        />

        <ul className="sr-only">
          {items.map((it, i) => (
            <li key={`${it.title}-${i}`}>
              <button type="button" onClick={() => controlsRef.current.go(i)}>
                {`Tampilkan ${it.title}`}
              </button>
            </li>
          ))}
        </ul>

        <div ref={capRef} className="cx-cap">
          <p className="cx-t clip" aria-live="polite">
            <span ref={capTitleRef}>{currentItem?.title}</span>
          </p>
          <p className="cx-s clip">
            <span ref={capSubRef}>
              {currentItem ? `${currentItem.kind} · ${currentItem.caption}` : ''}
            </span>
          </p>
          <Link
            className="cx-link"
            to={currentItem?.href || '/game'}
            onClick={(e) => {
              e.preventDefault();
              handleEnterItem(safeActive, e.clientX, e.clientY);
            }}
          >
            <span>{currentItem ? `${t('home.creative.enterRoute')} ${currentItem.href.split('?')[0]}` : ''}</span>
            <ArrowUpRight size={12} aria-hidden="true" />
          </Link>
        </div>

        <div className="cx-row">
          {fallbackUrls?.map((url, i) => {
            const it = items[i];
            if (!it) return null;
            return (
              <Link key={`${it.title}-fb-${i}`} to={it.href}>
                <img src={url} alt={it.title} />
                {`${it.title} — ${it.kind}`}
              </Link>
            );
          })}
        </div>
      </div>
      </div>

      <div
        className={`cx-cursor${cursor.active ? ' on' : ''}`}
        style={{ transform: `translate3d(${cursor.x}px,${cursor.y}px,0)` }}
        aria-hidden="true"
      >
        <b>{cursor.text}</b>
      </div>

      <div
        className={`cx-go${navOverlay.on ? ' on' : ''}`}
        style={
          {
            '--x': `${navOverlay.x}px`,
            '--y': `${navOverlay.y}px`,
          } as CSSProperties
        }
        aria-hidden="true"
      >
        <div>
          <span>
            {navOverlay.href ? `${t('home.creative.entering')} ${navOverlay.href.split('?')[0].toUpperCase()}` : ''}
          </span>
        </div>
      </div>
    </section>
  );
}
