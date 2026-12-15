import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Laptop,
  Music,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { gsap, useGSAP } from '../../../lib/gsap.js';
import { useReducedMotion } from '../../../lib/reducedMotion.js';
import { useLandingProfile } from '../../landing/api.js';
import { usePublicTracks } from '../api.js';
import { useMusicPlayer, useMusicPlayerTime } from '../musicPlayerContext.js';
import type { Track } from '../../../types/domain.ts';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function EqualizerBars({ active }: { active: boolean }) {
  return (
    <span className="inline-flex items-end gap-0.5 h-3 w-4 justify-center" aria-hidden="true">
      <span className={`w-0.5 bg-ink rounded-full ${active ? 'h-3 animate-pulse' : 'h-1.5'}`} />
      <span className={`w-0.5 bg-ink rounded-full ${active ? 'h-2 animate-pulse' : 'h-2.5'}`} />
      <span className={`w-0.5 bg-ink rounded-full ${active ? 'h-3 animate-pulse' : 'h-1'}`} />
    </span>
  );
}

function SetupSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-busy="true">
      <div className="rounded-[14px] border border-line bg-surface overflow-hidden">
        <div className="w-full aspect-[4/3] bg-bg animate-pulse" />
        <div className="h-14 border-t border-line bg-surface animate-pulse" />
      </div>
      <div className="rounded-[14px] border border-line bg-surface p-5 flex flex-col gap-4">
        <div className="h-6 w-32 bg-bg rounded animate-pulse" />
        <div className="h-20 w-full bg-bg rounded animate-pulse" />
        <div className="h-44 w-full bg-bg rounded animate-pulse" />
      </div>
    </div>
  );
}

export function WorkMusicSection() {
  const tracksQuery = usePublicTracks();
  const profileQuery = useLandingProfile();
  const tracks = useMemo(() => tracksQuery.data ?? [], [tracksQuery.data]);
  const profile = profileQuery.data;

  const {
    activeTrack,
    isPlaying,
    shuffle,
    repeat,
    playTrack,
    toggleTrack,
    togglePlayPause,
    next,
    prev,
    seek,
    toggleShuffle,
    cycleRepeat,
  } = useMusicPlayer();
  const { currentTime, duration } = useMusicPlayerTime();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const [draggingTime, setDraggingTime] = useState<number | null>(null);
  const [cachedDurations, setCachedDurations] = useState<Record<string, number>>({});

  // Read durations lazily for playlist items (lightweight metadata preload)
  useEffect(() => {
    if (typeof Audio === 'undefined' || tracks.length === 0) return undefined;
    let cancelled = false;
    const loaders: HTMLAudioElement[] = [];

    tracks.forEach((track) => {
      if (!track.audioUrl || cachedDurations[track._id]) return;
      try {
        const audio = new Audio();
        audio.preload = 'metadata';
        audio.src = track.audioUrl;
        const onMeta = () => {
          if (!cancelled && Number.isFinite(audio.duration) && audio.duration > 0) {
            setCachedDurations((prev) => ({ ...prev, [track._id]: audio.duration }));
          }
        };
        audio.addEventListener('loadedmetadata', onMeta, { once: true });
        loaders.push(audio);
      } catch {
        // Ignore in test/restricted environments
      }
    });

    return () => {
      cancelled = true;
      loaders.forEach((a) => {
        a.src = '';
      });
    };
  }, [tracks, cachedDurations]);

  useGSAP(
    () => {
      if (reducedMotion || !containerRef.current || tracks.length === 0) return;
      const cards = containerRef.current.querySelectorAll('.setup-card');
      if (cards.length === 0) return;

      gsap.from(cards, {
        y: 18,
        opacity: 0,
        duration: 0.5,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 85%',
          once: true,
        },
      });
    },
    { scope: containerRef, dependencies: [tracks.length, reducedMotion] }
  );

  const setupDevices = profile?.setupDevices ?? [];
  const setupImageUrl = profile?.setupImage?.url || null;
  const hasSetupContent = tracks.length > 0 || Boolean(setupImageUrl) || setupDevices.length > 0;

  if (!tracksQuery.isLoading && !tracksQuery.isError && !hasSetupContent) {
    return null;
  }

  // Display currently active track, or first playable track in the list
  const displayTrack: Track | null =
    activeTrack ?? tracks.find((t) => Boolean(t.audioUrl)) ?? tracks[0] ?? null;

  const isDisplayActive = Boolean(displayTrack && activeTrack?._id === displayTrack._id);
  const displayPlaying = isDisplayActive && isPlaying;
  const shownTime = isDisplayActive
    ? draggingTime !== null
      ? draggingTime
      : currentTime
    : 0;
  const displayDuration = isDisplayActive
    ? duration
    : displayTrack
      ? (cachedDurations[displayTrack._id] ?? 0)
      : 0;
  const maxTime = displayDuration > 0 ? displayDuration : 100;
  const progressPct =
    displayDuration > 0 ? Math.min(100, (shownTime / displayDuration) * 100) : 0;

  const handlePrimaryPlay = () => {
    if (!displayTrack || !displayTrack.audioUrl) return;
    if (isDisplayActive) {
      togglePlayPause();
    } else {
      playTrack(displayTrack, tracks);
    }
  };

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="My Coding Setup"
      className="bg-bg text-ink border-t border-line px-page-margin-mobile lg:px-page-margin py-gutter-xl"
    >
      <div className="flex flex-col gap-gutter-lg max-w-6xl mx-auto">
        {/* Centered Header */}
        <header className="flex flex-col items-center text-center gap-3 max-w-2xl mx-auto">
          <div className="flex items-center gap-4 w-full max-w-xs justify-center">
            <span className="h-px flex-1 bg-line-2 border-t border-line" aria-hidden="true" />
            <span className="type-mono-sm uppercase tracking-[0.22em] text-gray-700">SETUP</span>
            <span className="h-px flex-1 bg-line-2 border-t border-line" aria-hidden="true" />
          </div>
          <h2 className="type-display-lg text-ink tracking-tight">My Coding Setup</h2>
          <p className="text-sm sm:text-base text-gray-700">
            A rotating selection of focus-friendly tracks and instrumental loops that keep my
            coding sessions steady.
          </p>
        </header>

        {tracksQuery.isLoading ? (
          <SetupSkeleton />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* A. Device Setup Card */}
            <article className="setup-card rounded-[14px] border border-line bg-surface overflow-hidden flex flex-col justify-between self-start">
              <div className="w-full bg-bg overflow-hidden">
                {setupImageUrl ? (
                  <img
                    src={setupImageUrl}
                    alt={profile?.setupImage?.alt || 'My workspace and coding device setup'}
                    loading="lazy"
                    className="w-full h-auto block"
                  />
                ) : (
                  <div className="w-full aspect-[4/3] flex flex-col items-center justify-center p-8 text-center gap-3 bg-bg">
                    <Laptop size={40} strokeWidth={1.25} className="text-gray-500" aria-hidden="true" />
                    <span className="type-mono-sm uppercase text-gray-700">
                      WORKSPACE PHOTO · UPLOAD IN ADMIN SETTINGS
                    </span>
                  </div>
                )}
              </div>

              {setupDevices.length > 0 && (
                <ul
                  aria-label="Device setup list"
                  className="border-t border-line bg-surface px-4 py-3.5 flex flex-wrap gap-2"
                >
                  {setupDevices.map((item, idx) => (
                    <li
                      key={idx}
                      className="inline-flex items-center px-3 py-1 rounded-full border border-line bg-bg text-xs text-ink"
                    >
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>

            {/* B. Music Player + Scrollable Playlist Card */}
            <article className="setup-card rounded-[14px] border border-line bg-surface overflow-hidden flex flex-col">
              {/* Top Header */}
              <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Music size={18} strokeWidth={1.75} className="text-ink" aria-hidden="true" />
                  <h3 className="text-base font-semibold text-ink">Music</h3>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-line bg-bg type-mono-sm text-[11px] text-ink">
                  <span
                    className={`w-1.5 h-1.5 rounded-full bg-ink ${
                      displayPlaying ? 'animate-pulse' : 'opacity-40'
                    }`}
                    aria-hidden="true"
                  />
                  <span>Now Playing</span>
                </span>
              </div>

              {tracksQuery.isError ? (
                <div className="p-6 flex flex-col items-start gap-3">
                  <span className="type-mono-sm uppercase text-ink">COULD NOT LOAD TRACKS</span>
                  <button
                    type="button"
                    onClick={() => tracksQuery.refetch()}
                    className="px-4 py-1.5 rounded-full bg-ink text-bg type-mono-sm uppercase"
                  >
                    Try again
                  </button>
                </div>
              ) : tracks.length === 0 ? (
                <div className="p-8 text-center flex-1 flex items-center justify-center">
                  <span className="type-mono-sm uppercase text-gray-500">
                    No tracks published yet
                  </span>
                </div>
              ) : (
                <>
                  {/* Active Track Player */}
                  {displayTrack && (
                    <div className="px-5 py-3 flex flex-col gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-20 h-20 rounded-[12px] border border-line bg-bg overflow-hidden shrink-0">
                          {displayTrack.thumbnailUrl ? (
                            <img
                              src={displayTrack.thumbnailUrl}
                              alt={`${displayTrack.title} cover`}
                              className="w-full h-full object-cover grayscale"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Music size={22} className="text-gray-500" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 flex flex-col gap-2">
                          <div>
                            <p className="text-base font-semibold text-ink truncate">
                              {displayTrack.title}
                            </p>
                            <p className="text-xs text-gray-700 truncate">{displayTrack.artist}</p>
                          </div>

                          {/* Progress bar */}
                          <div className="flex flex-col gap-1">
                            <div className="relative flex items-center h-4">
                              <div className="w-full h-1 rounded-full bg-line overflow-hidden pointer-events-none">
                                <div
                                  className="h-full bg-ink"
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={maxTime}
                                step={0.1}
                                value={Math.min(shownTime, maxTime)}
                                disabled={!isDisplayActive}
                                aria-label="Seek track position"
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  setDraggingTime(val);
                                  seek(val);
                                }}
                                onPointerUp={() => setDraggingTime(null)}
                                onKeyUp={() => setDraggingTime(null)}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
                              />
                            </div>
                            <div className="flex items-center justify-between type-mono-sm text-[10px] text-gray-700 tabular-nums">
                              <span>{formatTime(shownTime)}</span>
                              <span>{displayDuration > 0 ? formatTime(displayDuration) : '--:--'}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Transport Controls */}
                      <div className="flex items-center justify-center gap-5 pb-1">
                        <button
                          type="button"
                          onClick={toggleShuffle}
                          aria-pressed={shuffle}
                          aria-label="Toggle shuffle"
                          className={`p-2 rounded-full transition-colors ${
                            shuffle ? 'text-ink bg-bg' : 'text-gray-500 hover:text-ink'
                          }`}
                        >
                          <Shuffle size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => (isDisplayActive ? prev() : handlePrimaryPlay())}
                          aria-label="Previous track"
                          className="p-2 rounded-full text-ink hover:bg-bg transition-colors"
                        >
                          <SkipBack size={18} />
                        </button>

                        <button
                          type="button"
                          onClick={handlePrimaryPlay}
                          disabled={!displayTrack.audioUrl}
                          aria-label={displayPlaying ? 'Pause' : 'Play'}
                          className="w-11 h-11 rounded-full bg-ink text-bg flex items-center justify-center hover:opacity-85 transition-opacity disabled:opacity-40"
                        >
                          {displayPlaying ? (
                            <Pause size={18} />
                          ) : (
                            <Play size={18} className="ml-0.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => (isDisplayActive ? next() : handlePrimaryPlay())}
                          aria-label="Next track"
                          className="p-2 rounded-full text-ink hover:bg-bg transition-colors"
                        >
                          <SkipForward size={18} />
                        </button>

                        <button
                          type="button"
                          onClick={cycleRepeat}
                          aria-label={`Repeat mode: ${repeat}`}
                          className={`relative p-2 rounded-full transition-colors ${
                            repeat !== 'off' ? 'text-ink bg-bg' : 'text-gray-500 hover:text-ink'
                          }`}
                        >
                          <Repeat size={16} />
                          {repeat === 'one' && (
                            <span className="absolute -top-0.5 -right-0.5 text-[9px] font-bold bg-ink text-bg rounded-full w-3.5 h-3.5 flex items-center justify-center">
                              1
                            </span>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Scrollable Playlist */}
                  <ul
                    aria-label="Playlist"
                    className="border-t border-line max-h-[250px] overflow-y-auto divide-y divide-line"
                  >
                    {tracks.map((track, idx) => {
                      const isCurrent = activeTrack?._id === track._id;
                      const playingNow = isCurrent && isPlaying;
                      const hasAudio = Boolean(track.audioUrl);
                      const dur =
                        isCurrent && duration > 0 ? duration : (cachedDurations[track._id] ?? 0);

                      return (
                        <li key={track._id}>
                          <button
                            type="button"
                            disabled={!hasAudio}
                            onClick={() => toggleTrack(track, tracks)}
                            aria-label={
                              !hasAudio
                                ? `${track.title} by ${track.artist} — Coming soon`
                                : playingNow
                                  ? `Pause ${track.title} by ${track.artist}`
                                  : `Play ${track.title} by ${track.artist}`
                            }
                            className={`w-full px-5 py-3 flex items-center gap-3 text-left transition-colors hover:bg-bg disabled:opacity-50 disabled:cursor-not-allowed ${
                              isCurrent ? 'bg-bg' : 'bg-surface'
                            }`}
                          >
                            <span className="w-5 shrink-0 flex items-center justify-center type-mono-sm text-xs text-gray-500 tabular-nums">
                              {playingNow ? <EqualizerBars active /> : `${idx + 1}.`}
                            </span>

                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-sm truncate ${
                                  isCurrent ? 'font-semibold text-ink' : 'font-medium text-ink'
                                }`}
                              >
                                {track.title}
                              </p>
                              <p className="text-xs text-gray-700 truncate">{track.artist}</p>
                            </div>

                            <div className="flex items-center gap-2.5 shrink-0">
                              <span className="type-mono-sm text-xs text-gray-700 tabular-nums">
                                {!hasAudio
                                  ? 'Coming soon'
                                  : dur > 0
                                    ? formatTime(dur)
                                    : '--:--'}
                              </span>
                              <span
                                aria-hidden="true"
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isCurrent ? 'bg-ink' : 'bg-transparent'
                                }`}
                              />
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </article>
          </div>
        )}
      </div>
    </div>
  );
}
