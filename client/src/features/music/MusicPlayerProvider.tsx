import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import type { Track } from '../../types/domain.ts';
import {
  MusicPlayerStateContext,
  MusicPlayerTimeContext,
  type MusicPlayerStateValue,
} from './musicPlayerContext.js';

const VOLUME_STORAGE_KEY = 'music-volume';

function readStoredVolume(): { volume: number; muted: boolean } {
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    if (!raw) return { volume: 0.75, muted: false };
    const parsed = JSON.parse(raw) as { volume?: unknown; muted?: unknown };
    const vol =
      typeof parsed.volume === 'number' && parsed.volume >= 0 && parsed.volume <= 1
        ? parsed.volume
        : 0.75;
    const muted = typeof parsed.muted === 'boolean' ? parsed.muted : false;
    return { volume: vol, muted };
  } catch {
    return { volume: 0.75, muted: false };
  }
}

function writeStoredVolume(volume: number, muted: boolean) {
  try {
    window.localStorage.setItem(VOLUME_STORAGE_KEY, JSON.stringify({ volume, muted }));
  } catch {
    // Ignore storage errors
  }
}

export function MusicPlayerProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith('/admin');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const failedIdsRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);

  const initialAudioPrefs = useMemo(() => readStoredVolume(), []);
  const [queue, setQueue] = useState<Track[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [volume, setVolumeState] = useState<number>(initialAudioPrefs.volume);
  const [muted, setMuted] = useState<boolean>(initialAudioPrefs.muted);
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [repeat, setRepeat] = useState<'off' | 'all' | 'one'>('all');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const queueRef = useRef(queue);
  const activeIndexRef = useRef(activeIndex);
  const shuffleRef = useRef(shuffle);
  const repeatRef = useRef(repeat);
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);
  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);
  useEffect(() => {
    shuffleRef.current = shuffle;
  }, [shuffle]);
  useEffect(() => {
    repeatRef.current = repeat;
  }, [repeat]);

  const activeTrack =
    activeIndex >= 0 && activeIndex < queue.length ? (queue[activeIndex] ?? null) : null;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  const getOrCreateAudio = useCallback(() => {
    if (!audioRef.current && typeof Audio !== 'undefined') {
      const audio = new Audio();
      audio.preload = 'metadata';
      audio.volume = volume;
      audio.muted = muted;
      audioRef.current = audio;
    }
    return audioRef.current;
  }, [muted, volume]);

  const findNextPlayableIndex = useCallback(
    (list: Track[], startFrom: number, dir: 1 | -1, skipFailed: boolean): number => {
      if (list.length === 0) return -1;
      if (shuffleRef.current && dir === 1) {
        const candidates = list
          .map((t, idx) => ({ t, idx }))
          .filter(
            ({ t, idx }) =>
              Boolean(t.audioUrl) &&
              idx !== startFrom &&
              (!skipFailed || !failedIdsRef.current.has(t._id))
          );
        if (candidates.length > 0) {
          const picked = candidates[Math.floor(Math.random() * candidates.length)];
          if (picked) return picked.idx;
        }
      }
      for (let step = 1; step <= list.length; step++) {
        const idx = (startFrom + step * dir + list.length) % list.length;
        const candidate = list[idx];
        if (!candidate?.audioUrl) continue;
        if (skipFailed && failedIdsRef.current.has(candidate._id)) continue;
        return idx;
      }
      return -1;
    },
    []
  );

  const loadAndPlayIndex = useCallback(
    (list: Track[], idx: number) => {
      const target = list[idx];
      if (!target || !target.audioUrl) return;

      const audio = getOrCreateAudio();
      setActiveIndex(idx);
      setIsOpen(true);
      setCurrentTime(0);
      setDuration(0);
      setIsLoading(true);

      if (!audio) return;
      if (audio.src !== new URL(target.audioUrl, window.location.origin).href) {
        audio.src = target.audioUrl;
        audio.load();
      }
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise
          .then(() => {
            setIsPlaying(true);
            setIsLoading(false);
          })
          .catch(() => {
            setIsPlaying(false);
            setIsLoading(false);
          });
      } else {
        setIsPlaying(true);
        setIsLoading(false);
      }
    },
    [getOrCreateAudio]
  );

  const playTrack = useCallback(
    (track: Track, nextQueue?: Track[]) => {
      if (!track.audioUrl) return;
      failedIdsRef.current.clear();
      const targetList = nextQueue && nextQueue.length > 0 ? nextQueue : queueRef.current;
      const resolvedList = targetList.some((t) => t._id === track._id)
        ? targetList
        : [track, ...targetList];
      setQueue(resolvedList);
      const idx = resolvedList.findIndex((t) => t._id === track._id);
      if (idx >= 0) {
        loadAndPlayIndex(resolvedList, idx);
      }
    },
    [loadAndPlayIndex]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !activeTrack) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      } else {
        setIsPlaying(true);
      }
    }
  }, [activeTrack, isPlaying]);

  const toggleTrack = useCallback(
    (track: Track, nextQueue?: Track[]) => {
      if (activeTrack && activeTrack._id === track._id) {
        togglePlayPause();
      } else {
        playTrack(track, nextQueue);
      }
    },
    [activeTrack, playTrack, togglePlayPause]
  );

  const next = useCallback(() => {
    const list = queueRef.current;
    const idx = findNextPlayableIndex(list, activeIndexRef.current, 1, false);
    if (idx >= 0) {
      loadAndPlayIndex(list, idx);
    }
  }, [findNextPlayableIndex, loadAndPlayIndex]);

  const prev = useCallback(() => {
    const list = queueRef.current;
    const idx = findNextPlayableIndex(list, activeIndexRef.current, -1, false);
    if (idx >= 0) {
      loadAndPlayIndex(list, idx);
    }
  }, [findNextPlayableIndex, loadAndPlayIndex]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback(
    (v: number) => {
      const clamped = Math.max(0, Math.min(1, v));
      setVolumeState(clamped);
      const nextMuted = clamped === 0 ? true : false;
      setMuted(nextMuted);
      if (audioRef.current) {
        audioRef.current.volume = clamped;
        audioRef.current.muted = nextMuted;
      }
      writeStoredVolume(clamped, nextMuted);
    },
    []
  );

  const toggleMute = useCallback(() => {
    setMuted((prevMuted) => {
      const nextMuted = !prevMuted;
      if (audioRef.current) {
        audioRef.current.muted = nextMuted;
      }
      writeStoredVolume(volume, nextMuted);
      return nextMuted;
    });
  }, [volume]);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((prev) => (prev === 'all' ? 'one' : prev === 'one' ? 'off' : 'all'));
  }, []);

  const close = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setIsOpen(false);
    setIsMinimized(false);
    setCurrentTime(0);
  }, []);

  // Stop external HTMLAudioElement when entering any /admin route
  useEffect(() => {
    if (isAdminRoute && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [isAdminRoute]);

  // Attach single HTMLAudioElement event listeners
  useEffect(() => {
    const audio = getOrCreateAudio();
    if (!audio) return undefined;

    const onLoadedMetadata = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      setIsLoading(false);
    };
    const onDurationChange = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    const onCanPlay = () => {
      setIsLoading(false);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      if (repeatRef.current === 'one') {
        audio.currentTime = 0;
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
        return;
      }
      const list = queueRef.current;
      if (repeatRef.current === 'off' && activeIndexRef.current >= list.length - 1 && !shuffleRef.current) {
        setIsPlaying(false);
        return;
      }
      const nextIdx = findNextPlayableIndex(list, activeIndexRef.current, 1, false);
      if (nextIdx >= 0) {
        loadAndPlayIndex(list, nextIdx);
      } else {
        setIsPlaying(false);
      }
    };
    const onError = () => {
      const list = queueRef.current;
      const current = list[activeIndexRef.current];
      if (current) {
        failedIdsRef.current.add(current._id);
      }
      setIsLoading(false);
      showToast("This track can't be played");
      const nextIdx = findNextPlayableIndex(list, activeIndexRef.current, 1, true);
      if (nextIdx >= 0) {
        loadAndPlayIndex(list, nextIdx);
      } else {
        setIsPlaying(false);
      }
    };

    let lastTick = 0;
    const onTimeUpdate = () => {
      const now = performance.now();
      if (now - lastTick >= 200) {
        lastTick = now;
        setCurrentTime(audio.currentTime || 0);
      }
    };

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    audio.addEventListener('timeupdate', onTimeUpdate);

    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('timeupdate', onTimeUpdate);
    };
  }, [findNextPlayableIndex, getOrCreateAudio, loadAndPlayIndex, showToast]);

  // Smooth rAF progress while playing
  useEffect(() => {
    if (!isPlaying) return undefined;
    let rafId = 0;
    const tick = () => {
      const audio = audioRef.current;
      if (audio && !audio.paused) {
        setCurrentTime(audio.currentTime || 0);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Cleanup single audio element on provider unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, []);

  // Media Session API integration
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    if (!activeTrack || !isOpen) {
      ms.metadata = null;
      return;
    }

    if (typeof MediaMetadata !== 'undefined') {
      ms.metadata = new MediaMetadata({
        title: activeTrack.title,
        artist: activeTrack.artist,
        artwork: activeTrack.thumbnailUrl
          ? [{ src: activeTrack.thumbnailUrl, sizes: '800x800', type: 'image/webp' }]
          : [],
      });
    }

    ms.setActionHandler('play', () => togglePlayPause());
    ms.setActionHandler('pause', () => togglePlayPause());
    ms.setActionHandler('previoustrack', () => prev());
    ms.setActionHandler('nexttrack', () => next());
    ms.setActionHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') {
        seek(details.seekTime);
      }
    });
  }, [activeTrack, isOpen, next, prev, seek, togglePlayPause]);

  const effectiveOpen = isOpen && !isAdminRoute;
  const effectivePlaying = isPlaying && !isAdminRoute;

  const stateValue = useMemo<MusicPlayerStateValue>(
    () => ({
      queue,
      activeIndex,
      activeTrack,
      isPlaying: effectivePlaying,
      isOpen: effectiveOpen,
      isMinimized,
      isLoading,
      volume,
      muted,
      shuffle,
      repeat,
      toastMessage,
      playTrack,
      toggleTrack,
      togglePlayPause,
      next,
      prev,
      seek,
      setVolume,
      toggleMute,
      toggleShuffle,
      cycleRepeat,
      setMinimized: setIsMinimized,
      close,
    }),
    [
      activeIndex,
      activeTrack,
      close,
      cycleRepeat,
      effectiveOpen,
      effectivePlaying,
      isLoading,
      isMinimized,
      muted,
      next,
      playTrack,
      prev,
      queue,
      repeat,
      seek,
      setVolume,
      shuffle,
      toastMessage,
      toggleMute,
      togglePlayPause,
      toggleShuffle,
      toggleTrack,
      volume,
    ]
  );

  const timeValue = useMemo(() => ({ currentTime, duration }), [currentTime, duration]);

  return (
    <MusicPlayerStateContext.Provider value={stateValue}>
      <MusicPlayerTimeContext.Provider value={timeValue}>
        {children}
        {!isAdminRoute && toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-4 z-40 rounded-full bg-ink text-bg border border-dark-outline px-4 py-2 text-xs font-medium"
          >
            {toastMessage}
          </div>
        )}
      </MusicPlayerTimeContext.Provider>
    </MusicPlayerStateContext.Provider>
  );
}
