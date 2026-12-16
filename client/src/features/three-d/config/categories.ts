import type { Asset3D } from '../../../types/domain.ts';
import type { TabOption } from '../../../components/ui/Tabs.jsx';
import { getLocalized } from '../../../lib/i18n.js';

export const ASSET_3D_CATEGORIES = ['Characters', 'Props', 'Environments'] as const;

export function categoryToSlug(category: string): string {
  return getLocalized(category, 'en').trim().toLowerCase().replace(/\s+/g, '-');
}

export function buildAsset3DTabs(assets: Asset3D[]): TabOption[] {
  const counts = new Map<string, number>();
  for (const cat of ASSET_3D_CATEGORIES) {
    counts.set(cat, 0);
  }
  for (const asset of assets) {
    const cat = getLocalized(asset.category, 'en') || 'Props';
    counts.set(cat, (counts.get(cat) ?? 0) + 1);
  }

  const tabs: TabOption[] = [{ key: 'all', label: 'All', count: assets.length }];
  for (const [cat, count] of counts.entries()) {
    tabs.push({
      key: categoryToSlug(cat),
      label: cat,
      count,
    });
  }
  return tabs;
}
