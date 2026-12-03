import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlaybackSourceStore } from '../../core/player/playbackSourceStore';
import { useLocalPlayerStore } from '../../features/local-library/store/localPlayerStore';
import { useSpotifyStore } from '../../features/spotify/store/spotifyStore';
import type {
  SpotifyLibraryItem,
  SpotifyPlaybackState,
  SpotifyTrack,
} from '../../features/spotify/types';
import { PlayerBar } from './PlayerBar';

const originalSetLocalVolume = useLocalPlayerStore.getState().setVolume;
const originalToggleFavorite = useSpotifyStore.getState().toggleFavorite;

const playingState: SpotifyPlaybackState = {
  paused: false,
  position: 1000,
  duration: 10_000,
  track_window: {
    current_track: {
      id: 'track-id',
      name: 'Canción de prueba',
      uri: 'spotify:track:track-id',
      artists: [{ name: 'Artista de prueba' }],
      album: { images: [] },
    },
    previous_tracks: [{
      id: 'previous-id',
      name: 'Canción anterior',
      uri: 'spotify:track:previous-id',
      artists: [{ name: 'Artista anterior' }],
      album: { images: [] },
    }],
    next_tracks: [{
      id: 'next-id',
      name: 'Canción siguiente',
      uri: 'spotify:track:next-id',
      artists: [{ name: 'Artista siguiente' }],
      album: { images: [] },
    }],
  },
};

const fullQueue: SpotifyTrack[] = [
  {
    id: 'previous-id',
    name: 'Canción anterior',
    uri: 'spotify:track:previous-id',
    duration_ms: 10_000,
    artists: [{ id: 'artist-id', name: 'Artista anterior', uri: 'spotify:artist:artist-id' }],
    album: {
      id: 'album-id',
      name: 'Álbum',
      uri: 'spotify:album:album-id',
      images: [],
      artists: [],
    },
  },
  {
    id: 'track-id',
    name: 'Canción de prueba',
    uri: 'spotify:track:track-id',
    duration_ms: 10_000,
    artists: [{ id: 'artist-id', name: 'Artista de prueba', uri: 'spotify:artist:artist-id' }],
    album: {
      id: 'album-id',
      name: 'Álbum',
      uri: 'spotify:album:album-id',
      images: [],
      artists: [],
    },
  },
  {
    id: 'next-id',
    name: 'Canción siguiente',
    uri: 'spotify:track:next-id',
    duration_ms: 10_000,
    artists: [{ id: 'artist-id', name: 'Artista siguiente', uri: 'spotify:artist:artist-id' }],
    album: {
      id: 'album-id',
      name: 'Álbum',
      uri: 'spotify:album:album-id',
      images: [],
      artists: [],
    },
  },
  {
    id: 'last-id',
    name: 'Otra canción',
    uri: 'spotify:track:last-id',
    duration_ms: 10_000,
    artists: [{ id: 'artist-id', name: 'Otro artista', uri: 'spotify:artist:artist-id' }],
    album: {
      id: 'album-id',
      name: 'Álbum',
      uri: 'spotify:album:album-id',
      images: [],
      artists: [],
    },
  },
];

const syncPlaybackState = vi.fn(async () => {
  const playbackState = useSpotifyStore.getState().playbackState;
  if (playbackState && !playbackState.paused) {
    useSpotifyStore.setState({
      playbackState: { ...playbackState, position: playbackState.position + 500 },
    });
  }
});

function getProgressValue() {
  return (screen.getByRole('slider', { name: 'Progreso de reproducción' }) as HTMLInputElement).value;
}

beforeEach(() => {
  vi.useFakeTimers();
  syncPlaybackState.mockClear();
  usePlaybackSourceStore.setState({ activeSource: 'spotify' });
  useSpotifyStore.setState({
    playbackState: playingState,
    deviceId: 'device-id',
    playbackQueue: [],
    playbackQueueIndex: 0,
    playbackQueueWindowEnd: 0,
    isReorderingQueue: false,
    syncPlaybackState,
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  usePlaybackSourceStore.setState({ activeSource: null });
  useLocalPlayerStore.setState({ volume: 0.8, setVolume: originalSetLocalVolume });
  useSpotifyStore.setState({
    playbackState: null,
    playbackQueue: [],
    playbackQueueIndex: 0,
    playbackQueueWindowEnd: 0,
    favoriteStatuses: {},
    toggleFavorite: originalToggleFavorite,
  });
  vi.useRealTimers();
});

describe('PlayerBar Spotify progress', () => {
  it('shows the active Spotify source and browser device', () => {
    render(<PlayerBar />);

    expect(screen.getByLabelText(
      'Fuente activa: Spotify · ARKLONE MUSIC (este navegador)',
    )).toBeTruthy();
  });

  it('opens the lyrics panel for the active Spotify track', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
      trackName: 'Canción de prueba',
      artistName: 'Artista de prueba',
      albumName: 'Álbum',
      duration: 10,
      instrumental: false,
      plainLyrics: 'Una línea',
      syncedLyrics: null,
    }))));
    render(<PlayerBar />);

    const lyricsButton = screen.getByRole('button', { name: 'Ver letra de la canción' });
    expect(lyricsButton.getAttribute('aria-expanded')).toBe('false');

    await act(async () => {
      lyricsButton.click();
    });

    expect(lyricsButton.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByLabelText('Letra de la canción')).toBeTruthy();
  });

  it('polls the SDK and advances using its current position', async () => {
    render(<PlayerBar />);

    expect(syncPlaybackState).toHaveBeenCalledTimes(1);
    expect(getProgressValue()).toBe('1.5');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(syncPlaybackState).toHaveBeenCalledTimes(3);
    expect(getProgressValue()).toBe('2.5');
  });

  it('does not poll when the local source is active', async () => {
    usePlaybackSourceStore.setState({ activeSource: 'local' });
    render(<PlayerBar />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(syncPlaybackState).not.toHaveBeenCalled();
  });

  it('keeps the position fixed when the SDK reports a paused state', async () => {
    useSpotifyStore.setState({
      playbackState: { ...playingState, paused: true, position: 1500 },
    });
    render(<PlayerBar />);

    expect(syncPlaybackState).toHaveBeenCalledTimes(1);
    expect(getProgressValue()).toBe('1.5');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(getProgressValue()).toBe('1.5');
  });

  it('shows the complete queue and lets the user move upcoming tracks', async () => {
    const reorderPlaybackQueue = vi.fn(async () => {});
    const removeUpcomingTrack = vi.fn(async () => {});
    useSpotifyStore.setState({
      playbackQueue: fullQueue,
      playbackQueueIndex: 1,
      playbackQueueWindowEnd: 4,
      reorderPlaybackQueue,
      removeUpcomingTrack,
    });
    render(<PlayerBar />);

    await act(async () => {
      screen.getByRole('button', { name: 'Cola de reproducción' }).click();
    });

    expect(screen.getByText('Lista completa')).toBeTruthy();
    expect(screen.getByText('Canción anterior')).toBeTruthy();
    expect(screen.getAllByText('Canción de prueba')).toHaveLength(2);
    expect(screen.getByText('Canción siguiente')).toBeTruthy();

    await act(async () => {
      screen.getByRole('button', { name: 'Mover Canción siguiente abajo' }).click();
    });

    expect(reorderPlaybackQueue).toHaveBeenCalledWith(2, 3);

    await act(async () => {
      screen.getByRole('button', { name: 'Quitar Otra canción de la cola' }).click();
    });

    expect(removeUpcomingTrack).toHaveBeenCalledWith(3);
  });

  it('mutes and restores the previous volume from the speaker button', async () => {
    const setVolume = vi.fn((volume: number) => {
      useLocalPlayerStore.setState({ volume });
    });
    usePlaybackSourceStore.setState({ activeSource: 'local' });
    useLocalPlayerStore.setState({ volume: 0.4, setVolume });
    render(<PlayerBar />);

    await act(async () => {
      screen.getByRole('button', { name: 'Silenciar' }).click();
    });
    expect(setVolume).toHaveBeenLastCalledWith(0);

    await act(async () => {
      screen.getByRole('button', { name: 'Activar sonido' }).click();
    });
    expect(setVolume).toHaveBeenLastCalledWith(0.4);
  });

  it('lets the user favorite and unfavorite the current Spotify track', async () => {
    const track = fullQueue[1];
    const toggleFavorite = vi.fn(async (_uri: string, _item: SpotifyLibraryItem) => {});
    useSpotifyStore.setState({
      playbackQueue: fullQueue,
      favoriteStatuses: { [track.uri]: false },
      toggleFavorite,
    });
    render(<PlayerBar />);

    await act(async () => {
      screen.getByRole('button', { name: `Agregar a favoritos: ${track.name}` }).click();
    });
    expect(toggleFavorite).toHaveBeenCalledWith(track.uri, track);

    await act(async () => {
      useSpotifyStore.setState({ favoriteStatuses: { [track.uri]: true } });
    });
    await act(async () => {
      screen.getByRole('button', { name: `Quitar de favoritos: ${track.name}` }).click();
    });
    expect(toggleFavorite).toHaveBeenLastCalledWith(track.uri, track);
  });
});
