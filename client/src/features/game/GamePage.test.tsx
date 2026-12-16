import { describe, it, expect, vi, beforeEach } from 'vitest';
import { resolveApiUrl } from '../../lib/absolutize.js';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import GamePage from './GamePage.jsx';
import {
  clearRiveAssetMemoryCache,
  loadRiveBufferWithProgress,
} from './lib/riveAssetCache.js';

function LocationEcho() {
  const loc = useLocation();
  return <span data-testid="location-search">{loc.search}</span>;
}

function renderGamePage(initialEntry = '/game') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <GamePage />
        <LocationEcho />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('GamePage (/game)', () => {
  beforeEach(() => {
    clearRiveAssetMemoryCache();
    vi.restoreAllMocks();
  });

  it('renders all 3 new games with exact /rive-game/ thumbnails and no legacy games', () => {
    renderGamePage('/game');

    expect(screen.getByText('Sniper Scope')).toBeInTheDocument();
    expect(screen.getByText('Studio Run')).toBeInTheDocument();
    expect(screen.getByText('The Brave Knight')).toBeInTheDocument();

    expect(screen.queryByText(/platformer \(mario-style\)/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/endless runner \(subway-style\)/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^shooting game$/i)).not.toBeInTheDocument();

    expect(screen.getByAltText('Sniper Scope thumbnail')).toHaveAttribute(
      'src',
      resolveApiUrl('/game-thumbs/thumbnail-snipergame.png')
    );
    expect(screen.getByAltText('Studio Run thumbnail')).toHaveAttribute(
      'src',
      resolveApiUrl('/game-thumbs/thumbnail-studio-run.png')
    );
    expect(screen.getByAltText('The Brave Knight thumbnail')).toHaveAttribute(
      'src',
      resolveApiUrl('/game-thumbs/thumbnail-the-brave-knight.png')
    );
  });

  it('filters games via ?tab= query param and updates URL on tab click', () => {
    renderGamePage('/game?tab=runner');

    expect(screen.getByRole('tab', { name: /runner/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Studio Run')).toBeInTheDocument();
    expect(screen.queryByText('Sniper Scope')).not.toBeInTheDocument();
    expect(screen.queryByText('The Brave Knight')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /action/i }));
    expect(screen.getByTestId('location-search')).toHaveTextContent('?tab=action');
    expect(screen.getByText('The Brave Knight')).toBeInTheDocument();
  });

  it('mounts Sniper Scope stage, toggles Fullscreen button, and exits cleanly', async () => {
    renderGamePage('/game');

    fireEvent.click(screen.getByRole('button', { name: /sniper scope/i }));
    const stage = await screen.findByLabelText(/sniper scope stage/i);
    expect(stage).toBeInTheDocument();
    expect(await screen.findByLabelText(/rifle scope\. move to aim/i)).toBeInTheDocument();

    const fsBtn = screen.getByRole('button', { name: /enter fullscreen/i });
    fireEvent.click(fsBtn);
    expect(stage).toHaveAttribute('data-fullscreen', 'true');

    const exitFsBtn = await screen.findByRole('button', { name: /exit fullscreen/i });
    fireEvent.click(exitFsBtn);
    expect(stage).toHaveAttribute('data-fullscreen', 'false');

    fireEvent.click(screen.getByRole('button', { name: /exit game/i }));
    expect(screen.queryByLabelText(/sniper scope stage/i)).not.toBeInTheDocument();
    expect(screen.getByText('Studio Run')).toBeInTheDocument();
  });

  it('shows download loading progress when opening a WebGL2 game via ?play= deep-link, decodes payload, and caches binary in memory', async () => {
    let resolveFetch: ((res: Response) => void) | null = null;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      (input) =>
        new Promise<Response>((resolve) => {
          const url = typeof input === 'string' ? input : input.toString();
          if (url.endsWith('/bundle')) {
            resolveFetch = resolve;
          } else {
            resolve(new Response(JSON.stringify({ data: [], error: null }), { status: 200 }));
          }
        })
    );

    renderGamePage('/game?play=studio-run');

    expect(await screen.findByLabelText(/studio run stage/i)).toBeInTheDocument();
    expect(await screen.findByRole('progressbar', { name: /loading studio run asset/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /enter fullscreen/i })).toBeInTheDocument();

    const plainBytes = new Uint8Array([82, 73, 86, 69, 1, 2, 3, 4]);
    const keyBytes = new Uint8Array([17, 34, 51, 68]);
    const encodedBytes = plainBytes.map((b, i) => b ^ keyBytes[i % keyBytes.length]);
    const seedBase64 = btoa(String.fromCharCode(...keyBytes));

    expect(resolveFetch).not.toBeNull();
    resolveFetch!(
      new Response(encodedBytes, {
        status: 200,
        headers: {
          'Content-Length': String(encodedBytes.byteLength),
          'X-Payload-Seed': seedBase64,
        },
      })
    );

    expect(
      await screen.findByText(/webgl2 ready — open in a webgl2-capable browser to play studio run/i)
    ).toBeInTheDocument();

    // Second request to loadRiveBufferWithProgress hits L1 memory cache without calling fetch again
    const callsBefore = fetchSpy.mock.calls.filter(([u]) => String(u).endsWith('/bundle')).length;
    const cachedBuf = await loadRiveBufferWithProgress('/api/games/studio-run/bundle');
    const callsAfter = fetchSpy.mock.calls.filter(([u]) => String(u).endsWith('/bundle')).length;
    expect(Array.from(new Uint8Array(cachedBuf))).toEqual(Array.from(plainBytes));
    expect(callsAfter).toBe(callsBefore);
  });
});
