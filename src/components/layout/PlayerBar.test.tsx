import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlaybackSourceStore } from '../../core/player/playbackSourceStore';
import { useSpotifyStore } from '../../features/spotify/store/spotifyStore';
import type { SpotifyPlaybackState } from '../../features/spotify/types';
import { PlayerBar } from './PlayerBar';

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
  useSpotifyStore.setState({ playbackState: playingState, syncPlaybackState });
});

afterEach(() => {
  cleanup();
  usePlaybackSourceStore.setState({ activeSource: null });
  useSpotifyStore.setState({ playbackState: null });
  vi.useRealTimers();
});

describe('PlayerBar Spotify progress', () => {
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

  it('shows previous and upcoming tracks in the playback queue', async () => {
    render(<PlayerBar />);

    await act(async () => {
      screen.getByRole('button', { name: 'Cola de reproducción' }).click();
    });

    expect(screen.getByText('Anteriores')).toBeTruthy();
    expect(screen.getByText('Canción anterior')).toBeTruthy();
    expect(screen.getByText('Siguientes')).toBeTruthy();
    expect(screen.getByText('Canción siguiente')).toBeTruthy();
  });
});
