import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tabs } from '../../components/ui/Tabs.jsx';
import { SilkBackground } from '../../components/ui/SilkBackground.jsx';
import { useTabQueryParam } from '../../components/ui/useTabQueryParam.js';
import { gsap, useGSAP } from '../../lib/gsap.js';
import { useReducedMotion } from '../../lib/reducedMotion.js';
import type { Asset3D } from '../../types/domain.ts';
import { usePublicAssets3D } from './api.js';
import { buildAsset3DTabs, categoryToSlug } from './config/categories.js';
import { Asset3DCard } from './components/Asset3DCard.jsx';
import { Asset3DModal } from './components/Asset3DModal.jsx';

function AssetSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-busy="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-[14px] border border-line bg-surface overflow-hidden flex flex-col"
        >
          <div className="w-full aspect-[4/3] bg-bg border-b border-line animate-pulse" />
          <div className="p-5 flex flex-col gap-2">
            <div className="h-3 w-24 bg-line rounded animate-pulse" />
            <div className="h-6 w-48 bg-line rounded animate-pulse" />
            <div className="h-4 w-full bg-bg rounded animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ThreeDPage() {
  const { t } = useTranslation();
  const query = usePublicAssets3D();
  const assets = useMemo(() => query.data ?? [], [query.data]);
  const tabs = useMemo(() => buildAsset3DTabs(assets), [assets]);
  const validKeys = useMemo(() => tabs.map((t) => t.key), [tabs]);
  const [activeTab, setActiveTab] = useTabQueryParam(validKeys, 'all');
  const [selectedAsset, setSelectedAsset] = useState<{ asset: Asset3D; index: number } | null>(
    null
  );

  const panelRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  const filteredAssets = useMemo(() => {
    if (activeTab === 'all') return assets;
    return assets.filter((a) => categoryToSlug(a.category) === activeTab);
  }, [activeTab, assets]);

  useGSAP(
    () => {
      if (reducedMotion || !panelRef.current) return;
      const cards = panelRef.current.querySelectorAll('.asset-3d-card');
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
    { scope: panelRef, dependencies: [activeTab, filteredAssets.length, reducedMotion] }
  );

  return (
    <div className="relative overflow-hidden bg-bg text-ink min-h-screen">
      <SilkBackground />
      <section className="relative z-10 px-page-margin-mobile lg:px-page-margin pt-gutter-xl pb-gutter-xl">
        <div className="flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <span className="type-mono-sm uppercase text-gray-700">{t('creative.threeD.kicker')}</span>
            <h1 className="type-display-lg text-ink tracking-tight">
              {t('creative.threeD.title', { count: filteredAssets.length })}
            </h1>
            <p className="text-base text-gray-700 max-w-2xl">
              {t('creative.threeD.subtitle')}
            </p>
          </header>

          <div className="pb-gutter-sm border-b border-line flex items-center justify-between gap-4">
            <Tabs
              tabs={tabs}
              activeKey={activeTab}
              onChange={setActiveTab}
              ariaLabel={t('creative.threeD.filterAria')}
              idPrefix="assets-3d"
            />
          </div>

          <div
            ref={panelRef}
            id="assets-3d-panel"
            role="tabpanel"
            aria-labelledby={`assets-3d-tab-${activeTab}`}
          >
            {query.isLoading ? (
              <AssetSkeletonGrid />
            ) : query.isError ? (
              <div className="rounded-[14px] border border-line bg-surface p-8 flex flex-col items-start gap-3">
                <span className="type-mono-sm uppercase text-ink">{t('creative.threeD.errorTitle')}</span>
                <p className="text-sm text-gray-700">
                  {t('creative.threeD.errorDesc')}
                </p>
                <button
                  type="button"
                  onClick={() => query.refetch()}
                  className="px-4 py-1.5 rounded-full bg-ink text-bg type-mono-sm uppercase hover:bg-surface hover:text-ink border border-ink transition-colors"
                >
                  {t('common.retry')}
                </button>
              </div>
            ) : filteredAssets.length === 0 ? (
              <div className="rounded-[14px] border border-line bg-surface p-10 text-center flex flex-col items-center gap-2">
                <span className="type-mono-sm uppercase text-gray-700">{t('creative.threeD.emptyTitle')}</span>
                <p className="text-sm text-gray-700">
                  {t('creative.threeD.emptyDesc')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredAssets.map((asset, index) => (
                  <Asset3DCard
                    key={asset._id}
                    asset={asset}
                    index={index}
                    active={!selectedAsset}
                    onSelect={(item) => setSelectedAsset({ asset: item, index })}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <Asset3DModal
        asset={selectedAsset?.asset ?? null}
        index={selectedAsset?.index ?? 0}
        onClose={() => setSelectedAsset(null)}
      />
    </div>
  );
}
