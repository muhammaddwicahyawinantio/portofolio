import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { gsap, requestScrollTriggerRefresh, ScrollTrigger, useGSAP } from '../../../../lib/gsap.js';
import { EASINGS, MEDIA_QUERIES } from '../../../../constants/motion.js';
import { useCreativeItems } from '../../api.js';
import { DEFAULT_CREATIVE_ITEMS, type CreativeItemData } from './creativeItems.js';
import { ExposureCarousel, type ExposureCursorState } from './ExposureCarousel.jsx';

const CX_CSS = `
  @keyframes cx-rise{from{transform:translateY(105%)}}
  .cx{position:relative;z-index:10;height:115svh;min-height:680px;overflow:hidden;background:#fafafa;color:#0a0a0a;font-family:"Inter",system-ui,sans-serif;--mono:"JetBrains Mono",ui-monospace,Menlo,monospace;display:flex;flex-direction:column;justify-content:center}
  .cx-parallax{position:relative;width:100%;height:100%;display:flex;flex-direction:column;justify-content:center;will-change:transform}
  .cx-head{position:absolute;z-index:3;top:clamp(92px,11vh,124px);left:0;right:0;padding:0 clamp(20px,6vw,96px);display:flex;justify-content:flex-end;pointer-events:none}
  .cx-h{margin:0;font-size:clamp(20px,2.4vw,32px);font-weight:800;letter-spacing:-.04em;line-height:1;text-align:right;white-space:nowrap;will-change:transform}
  .cx-stage{position:relative;width:100%;height:clamp(420px,62svh,580px);margin-top:clamp(48px,6vh,72px);outline:none;user-select:none;container-type:size}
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
  .cx-row a{flex:none;width:min(56vw,17rem);scroll-snap-align:center;color:inherit;text-decoration:none;font-weight:500}
  .cx-row img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:6px;margin-bottom:10px}
`;

export function CreativeSection() {
  const navigate = useNavigate();
  const creativeQuery = useCreativeItems();

  const items = useMemo<CreativeItemData[]>(() => {
    const apiItems = creativeQuery.data;
    if (!apiItems || apiItems.length === 0) return DEFAULT_CREATIVE_ITEMS;
    return apiItems.map((it) => ({
      title: it.title,
      kind: it.kind === '3d' ? '3D' : 'GAME',
      caption: it.summary || (it.kind === '3d' ? 'Three.js' : 'Canvas game'),
      href: it.routePath || (it.kind === '3d' ? '/creative/3d' : '/creative/game'),
      src: it.coverMediaId?.url || '',
    }));
  }, [creativeQuery.data]);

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
        if (parallax) gsap.set(parallax, { clearProps: 'transform' });
        gsap.set(title, { clearProps: 'transform' });
        const secRect = section.getBoundingClientRect();
        const titleRect = title.getBoundingClientRect();
        const startScale = Math.max(
          1.2,
          Math.min(1.75, (secRect.width * 0.72) / Math.max(1, titleRect.width))
        );
        const dx =
          secRect.left + secRect.width / 2 - (titleRect.left + titleRect.width / 2);
        const dy =
          secRect.top + secRect.height * 0.42 - (titleRect.top + titleRect.height / 2);

        if (parallax) {
          gsap.fromTo(
            parallax,
            { y: -72 },
            {
              y: 0,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top bottom',
                end: 'top top',
                scrub: true,
                invalidateOnRefresh: true,
              },
            }
          );
        }

        gsap.set(title, { x: dx, y: dy, scale: startScale, transformOrigin: 'center center' });
        if (stage) gsap.set(stage, { opacity: 0, y: 28 });

        const playTl = gsap.timeline({ paused: true });
        playTl
          .to(
            title,
            { x: 0, y: 0, scale: 1, ease: EASINGS.heavyInOut, duration: 0.8 },
            0
          )
          .call(
            () => {
              pendingEntryRef.current = true;
              controlsRef.current.startEntry();
            },
            [],
            0.2
          );

        if (stage) {
          playTl.to(
            stage,
            { opacity: 1, y: 0, ease: EASINGS.heavyOut, duration: 0.6 },
            0.2
          );
        }

        ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          once: true,
          invalidateOnRefresh: true,
          onEnter: () => {
            playTl.play();
          },
        });
      });

      mm.add(MEDIA_QUERIES.reducedMotion, () => {
        pendingEntryRef.current = true;
        controlsRef.current.startEntry();
        gsap.set([parallax, title, stage].filter(Boolean), { clearProps: 'transform,opacity' });
      });

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  useEffect(() => {
    requestScrollTriggerRefresh();
    return () => {
      if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
    };
  }, []);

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

  const handleFallback = useCallback((urls: string[]) => {
    setFallbackUrls(urls);
  }, []);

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

      <div ref={parallaxRef} className="cx-parallax">
        <header className="cx-head">
          <h2 ref={titleRef} className="cx-h">
            CREATIVE PLAYGROUND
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
          onEntered={() => setEntered(true)}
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
            to={currentItem?.href || '/creative/game'}
            onClick={(e) => {
              e.preventDefault();
              handleEnterItem(safeActive, e.clientX, e.clientY);
            }}
          >
            <span>{currentItem ? `Masuk ${currentItem.href}` : ''}</span>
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
          <span>{navOverlay.href ? `MASUK ${navOverlay.href.toUpperCase()}` : ''}</span>
        </div>
      </div>
    </section>
  );
}
