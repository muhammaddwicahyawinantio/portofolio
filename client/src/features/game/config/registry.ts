import type { TabOption } from '../../../components/ui/Tabs.jsx';
import type { GameCategory, GameDefinition } from '../types.js';

export const GAME_CATEGORIES: readonly GameCategory[] = ['Shooter', 'Runner', 'Action'];

export const GAME_REGISTRY: readonly GameDefinition[] = [
  {
    id: 'sniper-scope',
    title: 'Sniper Scope',
    slug: 'sniper-scope',
    category: 'Shooter',
    runtime: 'sniper-canvas',
    description:
      'Full-screen precision rifle scope range with lit green mil-dot reticle, breathing sway, fracturing glass bottles, steel plates, and synthesized acoustics.',
    controlsHint:
      'Mouse/drag to aim · Click/tap/Space to fire · Scroll/+/- to zoom (1x–5x) · Hold Shift to steady',
    thumbnailUrl: '/game-thumbs/thumbnail-snipergame.png',
    order: 1,
  },
  {
    id: 'studio-run',
    title: 'Studio Run',
    slug: 'studio-run',
    category: 'Runner',
    runtime: 'webgl2-engine',
    description:
      'Interactive side-scrolling studio adventure powered by GPU WebGL2 vector graphics, nested scenes, and spatial audio.',
    controlsHint: 'Click / tap / keyboard inside stage to interact · Press Fullscreen for 1080p view',
    thumbnailUrl: '/game-thumbs/thumbnail-studio-run.png',
    bundleUrl: '/api/games/studio-run/bundle',
    artboard: 'Control',
    stateMachine: 'STATE MACHINE',
    order: 2,
  },
  {
    id: 'the-brave-knight',
    title: 'The Brave Knight',
    slug: 'the-brave-knight',
    category: 'Action',
    runtime: 'webgl2-engine',
    description:
      'Interactive boss-fight mini-game against Big Mon driven by real-time state machines, sword & bow combat hitboxes, and falling stone hazards.',
    controlsHint: 'Click / tap combat icons & levers inside stage · Press Fullscreen for immersive view',
    thumbnailUrl: '/game-thumbs/thumbnail-the-brave-knight.png',
    bundleUrl: '/api/games/the-brave-knight/bundle',
    artboard: 'Main artboard',
    stateMachine: 'State Machine 1',
    order: 3,
  },
];

export function buildGameTabs(games: readonly GameDefinition[] = GAME_REGISTRY): TabOption[] {
  return [
    { key: 'all', label: 'All', count: games.length },
    ...GAME_CATEGORIES.map((cat) => ({
      key: cat.toLowerCase(),
      label: cat,
      count: games.filter((g) => g.category === cat).length,
    })),
  ];
}
