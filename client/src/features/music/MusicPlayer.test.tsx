import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MusicPlayerProvider } from './MusicPlayerProvider.jsx';
import { WorkMusicSection } from './components/WorkMusicSection.jsx';
import * as musicApi from './api.js';
import type { Track } from '../../types/domain.ts';

const MOCK_TRACKS: Track[] = [
  {
    _id: 't1',
    title: 'Midnight Compile',
    artist: 'Neon Static',
    thumbnailUrl: '/uploads/seed/music/midnight-compile.webp',
    audioUrl: '/uploads/seed/music/midnight-compile.mp3',
    audioSize: 240000,
    order: 1,
    published: true,
    seedKey: 'dummy-1',
  },
  {
    _id: 't2',
    title: 'Soft Reboot',
    artist: 'Paper Moons',
    thumbnailUrl: '/uploads/seed/music/soft-reboot.webp',
    audioUrl: '/uploads/seed/music/soft-reboot.mp3',
    audioSize: 240000,
    order: 2,
    published: true,
    seedKey: 'dummy-2',
  },
  {
    _id: 't3',
    title: 'No Audio Yet Track',
    artist: 'Silent Band',
    thumbnailUrl: null,
    audioUrl: null,
    audioSize: null,
    order: 3,
    published: true,
  },
];

let createdAudios: FakeAudio[] = [];

class FakeAudio extends EventTarget {
  src = '';
  preload = 'metadata';
  volume = 0.75;
  muted = false;
  currentTime = 0;
  duration = 30;
  paused = true;

  load = vi.fn();
  play = vi.fn(() => {
    this.paused = false;
    this.dispatchEvent(new Event('play'));
    return Promise.resolve();
  });
  pause = vi.fn(() => {
    this.paused = true;
    this.dispatchEvent(new Event('pause'));
  });
}

function AdminNavHelper() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate('/admin')}>
      Go Admin
    </button>
  );
}

function renderMusic(tracks: Track[] = MOCK_TRACKS) {
  vi.spyOn(musicApi, 'usePublicTracks').mockReturnValue({
    data: tracks,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  } as unknown as ReturnType<typeof musicApi.usePublicTracks>);

  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={['/about']}>
        <MusicPlayerProvider>
          <WorkMusicSection />
          <AdminNavHelper />
        </MusicPlayerProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  createdAudios = [];
  class MockAudio extends FakeAudio {
    constructor() {
      super();
      createdAudios.push(this);
    }
  }
  vi.stubGlobal('Audio', MockAudio);
});

describe('MusicPlayerProvider & WorkMusicSection (My Coding Setup)', () => {
  it('hides Setup section completely when there are no published tracks and no setup data', () => {
    renderMusic([]);
    expect(screen.queryByText(/My Coding Setup/i)).not.toBeInTheDocument();
  });

  it('plays track from playlist, syncs Music Player card, toggles shuffle/repeat, advances on ended, skips on error, and stops on /admin', async () => {
    renderMusic(MOCK_TRACKS);

    expect(screen.getByRole('heading', { name: /My Coding Setup/i })).toBeInTheDocument();

    // Coming soon track is disabled
    const comingSoonBtn = screen.getByRole('button', { name: /No Audio Yet Track.*Coming soon/i });
    expect(comingSoonBtn).toBeDisabled();

    // Play first track from playlist
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Play Midnight Compile by Neon Static/i }));
    });

    // Provider creates exactly one active Audio element that gets played
    const playedAudios = createdAudios.filter((a) => a.play.mock.calls.length > 0);
    expect(playedAudios).toHaveLength(1);
    const audio = playedAudios[0]!;

    const setupRegion = screen.getByRole('region', { name: 'My Coding Setup' });
    expect(setupRegion).toHaveTextContent('Midnight Compile');

    // Toggle shuffle
    const shuffleBtn = screen.getByRole('button', { name: /Toggle shuffle/i });
    fireEvent.click(shuffleBtn);
    expect(shuffleBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(shuffleBtn);

    // Ended -> advances to track 2 (Soft Reboot)
    await act(async () => {
      audio.dispatchEvent(new Event('ended'));
    });
    expect(screen.getByRole('button', { name: /Pause Soft Reboot by Paper Moons/i })).toBeInTheDocument();

    // Error -> shows toast and skips to next valid track (Midnight Compile, skipping t3 with null audioUrl)
    await act(async () => {
      audio.dispatchEvent(new Event('error'));
    });
    expect(screen.getByText("This track can't be played")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pause Midnight Compile by Neon Static/i })).toBeInTheDocument();

    // Entering /admin stops audio
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Go Admin' }));
    });
    expect(audio.pause).toHaveBeenCalled();
  });
});
