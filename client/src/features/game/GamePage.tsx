import { useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Maximize2, Play } from 'lucide-react';
import { Tabs } from '../../components/ui/Tabs.jsx';
import { SilkBackground } from '../../components/ui/SilkBackground.jsx';
import { useTabQueryParam } from '../../components/ui/useTabQueryParam.js';
import { gsap, useGSAP } from '../../lib/gsap.js';
import { useReducedMotion } from '../../lib/reducedMotion.js';
import { resolveApiUrl } from '../../lib/absolutize.js';
import { useGamesCatalog } from './api.js';
import { buildGameTabs, GAME_REGISTRY } from './config/registry.js';
import { GameStage } from './components/GameStage.jsx';
import type { GameDefinition } from './types.js';

export default function GamePage() {
  const { t } = useTranslation();
  const gamesQuery = useGamesCatalog();
  const games = gamesQuery.data ?? GAME_REGISTRY;

  const tabs = useMemo(() => buildGameTabs(games), [games]);
  const validKeys = useMemo(() => tabs.map((t) => t.key), [tabs]);
  const [activeTab] = useTabQueryParam(validKeys, 'all');
  const [searchParams, setSearchParams] = useSearchParams();

  const playParam = searchParams.get('play');
  const activeGame = useMemo<GameDefinition | null>(() => {
    if (!playParam) return null;
    return games.find((g) => g.id === playParam || g.slug === playParam) ?? null;
  }, [games, playParam]);

  const openGame = useCallback(
    (game: GameDefinition) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('play', game.id);
          return next;
        },
        { replace: false }
      );
    },
    [setSearchParams]
  );

  const closeGame = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('play');
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  const filteredGames = useMemo(() => {
    if (activeTab === 'all') return games;
    return games.filter((g) => g.category.toLowerCase() === activeTab);
  }, [activeTab, games]);

  useGSAP(
    () => {
      if (reducedMotion || !panelRef.current || activeGame) return;
      const cards = panelRef.current.querySelectorAll('.game-card');
      if (cards.length === 0) return;
      gsap.fromTo(
        cards,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.35,
          stagger: 0.05,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    },
    { scope: panelRef, dependencies: [activeTab, activeGame, reducedMotion] }
  );

  return (
    <div className="relative overflow-hidden bg-bg text-ink min-h-screen">
      <SilkBackground />
      <section
        className={`relative ${activeGame ? '' : 'z-10'} px-page-margin-mobile lg:px-page-margin pt-gutter-xl pb-gutter-xl`}
      >
        <div className="flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <span className="type-mono-sm uppercase text-gray-700">{t('creative.game.kicker')}</span>
            <h1 className="type-display-lg text-ink tracking-tight">
              {t('creative.game.title', { count: filteredGames.length })}
            </h1>
            <p className="text-base text-gray-700 max-w-2xl">
              {t('creative.game.subtitle')}
            </p>
          </header>

          <div className="pb-gutter-sm border-b border-line flex items-center justify-between gap-4">
            <Tabs
              tabs={tabs}
              activeKey={activeTab}
              onChange={(key) => {
                setSearchParams(
                  (prev) => {
                    const next = new URLSearchParams(prev);
                    next.delete('play');
                    if (key === 'all') next.delete('tab');
                    else next.set('tab', key);
                    return next;
                  },
                  { replace: false }
                );
              }}
              ariaLabel={t('creative.game.filterAria')}
              idPrefix="games"
            />
          </div>

          <div
            ref={panelRef}
            id="games-panel"
            role="tabpanel"
            aria-labelledby={`games-tab-${activeTab}`}
          >
            {activeGame ? (
              <GameStage key={activeGame.id} game={activeGame} onExit={closeGame} />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredGames.map((game, index) => {
                  const num = String(index + 1).padStart(2, '0');
                  const engineLabel =
                    game.runtime === 'webgl2-engine' ? 'WebGL2 Engine' : 'Canvas 2D';
                  return (
                    <article
                      key={game.id}
                      className="game-card group rounded-[14px] border border-line bg-surface overflow-hidden hover:border-ink transition-colors duration-150 ease-[var(--ease-ui)] flex flex-col justify-between"
                    >
                      <button
                        type="button"
                        onClick={() => openGame(game)}
                        className="flex-1 text-left flex flex-col justify-between focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink"
                      >
                        <div className="w-full aspect-video bg-[#0A0A0A] border-b border-line overflow-hidden relative">
                          <img
                            src={resolveApiUrl(game.thumbnailUrl)}
                            alt={`${game.title} thumbnail`}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
                          />
                        </div>

                        <div className="p-6 flex-1 flex flex-col justify-between gap-6">
                          <div className="flex flex-col gap-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="type-mono-sm uppercase text-gray-700">
                                {num} · {game.category}
                              </span>
                              <span className="type-mono-sm uppercase text-gray-700">
                                {engineLabel}
                              </span>
                            </div>

                            <h2 className="type-headline-md text-ink tracking-tight group-hover:translate-x-1 transition-transform duration-150 ease-[var(--ease-ui)]">
                              {game.title}
                            </h2>

                            <p className="text-sm text-gray-700 leading-relaxed">
                              {game.description}
                            </p>
                          </div>

                          <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
                            <span className="inline-flex items-center gap-1.5 type-mono-sm uppercase text-gray-700">
                              <Maximize2 size={12} aria-hidden="true" />
                              <span>{t('creative.game.fullscreenReady')}</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-ink text-bg type-mono-sm uppercase group-hover:bg-surface group-hover:text-ink border border-ink transition-colors">
                              <Play size={12} aria-hidden="true" />
                              <span>{t('creative.game.playNow')}</span>
                            </span>
                          </div>
                        </div>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
