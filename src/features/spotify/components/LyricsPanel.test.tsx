import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LyricsPanel } from './LyricsPanel';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('LyricsPanel', () => {
  it('shows synchronized lyrics for the active Spotify track', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      trackName: 'Canción de prueba',
      artistName: 'Artista de prueba',
      albumName: 'Álbum de prueba',
      duration: 180,
      instrumental: false,
      plainLyrics: 'Primera línea\nSegunda línea',
      syncedLyrics: '[00:00.00]Primera línea\n[00:02.00]Segunda línea',
    }))));

    render(
      <LyricsPanel
        isOpen
        track={{
          id: 'spotify:track:track-id',
          trackName: 'Canción de prueba',
          artistName: 'Artista de prueba',
          albumName: 'Álbum de prueba',
          durationSeconds: 180,
        }}
        currentTime={2.5}
        onClose={vi.fn()}
      />,
    );

    expect(await screen.findByText('Primera línea')).toBeTruthy();
    expect(screen.getByText('Segunda línea')).toBeTruthy();
    expect(screen.getByText('Letras proporcionadas por LRCLIB')).toBeTruthy();
  });

  it('explains when lyrics are unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })));

    render(
      <LyricsPanel
        isOpen
        track={{
          id: 'spotify:track:missing',
          trackName: 'Sin letra',
          artistName: 'Artista',
        }}
        currentTime={0}
        onClose={vi.fn()}
      />,
    );

    expect(await screen.findByText('No encontramos letras para esta canción.')).toBeTruthy();
  });
});
