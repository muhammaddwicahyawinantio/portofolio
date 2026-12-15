import { createContext, useContext } from 'react';
import type { Track } from '../../types/domain.ts';

export interface MusicPlayerStateValue {
  queue: Track[];
  activeIndex: number;
  activeTrack: Track | null;
  isPlaying: boolean;
  isOpen: boolean;
  isMinimized: boolean;
  isLoading: boolean;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: 'off' | 'all' | 'one';
  toastMessage: string | null;
  playTrack: (track: Track, nextQueue?: Track[]) => void;
  toggleTrack: (track: Track, nextQueue?: Track[]) => void;
  togglePlayPause: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setMinimized: (min: boolean) => void;
  close: () => void;
}

export interface MusicPlayerTimeValue {
  currentTime: number;
  duration: number;
}

export const MusicPlayerStateContext = createContext<MusicPlayerStateValue | null>(null);
export const MusicPlayerTimeContext = createContext<MusicPlayerTimeValue>({
  currentTime: 0,
  duration: 0,
});

const NOOP_PLAYER: MusicPlayerStateValue = {
  queue: [],
  activeIndex: -1,
  activeTrack: null,
  isPlaying: false,
  isOpen: false,
  isMinimized: false,
  isLoading: false,
  volume: 0.75,
  muted: false,
  shuffle: false,
  repeat: 'all',
  toastMessage: null,
  playTrack: () => {},
  toggleTrack: () => {},
  togglePlayPause: () => {},
  next: () => {},
  prev: () => {},
  seek: () => {},
  setVolume: () => {},
  toggleMute: () => {},
  toggleShuffle: () => {},
  cycleRepeat: () => {},
  setMinimized: () => {},
  close: () => {},
};

export function useMusicPlayer() {
  const ctx = useContext(MusicPlayerStateContext);
  return ctx ?? NOOP_PLAYER;
}

export function useMusicPlayerTime() {
  return useContext(MusicPlayerTimeContext);
}
