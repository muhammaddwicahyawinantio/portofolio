export type GameCategory = 'Shooter' | 'Runner' | 'Action';

export type GameRuntimeKind = 'sniper-canvas' | 'webgl2-engine';

export type GameId = 'sniper-scope' | 'studio-run' | 'the-brave-knight';

export interface GameDefinition {
  id: GameId;
  title: string;
  slug: string;
  category: GameCategory;
  runtime: GameRuntimeKind;
  description: string;
  controlsHint: string;
  thumbnailUrl: string;
  bundleUrl?: string;
  artboard?: string;
  stateMachine?: string;
  order: number;
}
