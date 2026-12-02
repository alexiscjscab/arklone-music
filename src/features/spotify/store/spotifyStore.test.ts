import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlaybackSourceStore } from '../../../core/player/playbackSourceStore';
import { useSpotifyStore } from './spotifyStore';
import { startSpotifyPlayback } from '../services/spotifyApi';
import type { SpotifyTrack } from '../types';

const { playerMock } = vi.hoisted(() => ({
  playerMock: {
    connect: vi.fn(async (handlers: { onReady: (deviceId: string) => void }) => {
      handlers.onReady('device-id');
    }),
    disconnect: vi.fn(),
    activateElement: vi.fn(async () => {}),
    togglePlay: vi.fn(async () => {}),
    play: vi.fn(async () => {}),
    pause: vi.fn(async () => {}),
    nextTrack: vi.fn(async () => {}),
    previousTrack: vi.fn(async () => {}),
    getCurrentState: vi.fn(async () => null),
    seek: vi.fn(async () => {}),
    setVolume: vi.fn(async () => {}),
  },
}));

vi.mock('../services/spotifyPlayerEngine', () => ({
  SpotifyPlayerEngine: vi.fn(function () {
    return playerMock;
  }),
}));

vi.mock('../services/spotifyAuthService', () => ({
  spotifyAuthService: {
    isConfigured: true,
    handleAuthorizationCallback: vi.fn(async () => false),
    restoreSession: vi.fn(async () => 'access-token'),
    getAccessToken: vi.fn(async () => 'access-token'),
    startAuthorization: vi.fn(async () => {}),
    disconnect: vi.fn(),
  },
}));

vi.mock('../services/spotifyApi', () => ({
  addSpotifyPlaylistItems: vi.fn(async () => {}),
  checkLibraryItems: vi.fn(async (uris: string[]) => uris.map(() => false)),
  createSpotifyPlaylist: vi.fn(),
  getCurrentPlaylists: vi.fn(async () => ({ items: [], next: null, total: 0 })),
  getCurrentProfile: vi.fn(async () => ({
    id: 'profile-id',
    display_name: 'Listener',
    images: [],
    external_urls: { spotify: 'https://open.spotify.com/user/profile-id' },
  })),
  getFollowedArtists: vi.fn(async () => ({
    artists: {
      items: [],
      next: null,
      total: 0,
      cursors: { after: null, before: null },
    },
  })),
  getPathFromNext: vi.fn(),
  getSavedAlbums: vi.fn(async () => ({ items: [], next: null, total: 0 })),
  getSavedTracks: vi.fn(async () => ({ items: [], next: null, total: 0 })),
  removeLibraryItem: vi.fn(async () => {}),
  saveLibraryItem: vi.fn(async () => {}),
  searchSpotifyCatalog: vi.fn(),
  SpotifyApiError: class extends Error {
    status = 500;
    retryAfterSeconds = null;
  },
  startSpotifyContext: vi.fn(async () => {}),
  startSpotifyPlayback: vi.fn(async () => {}),
}));

function makeTrack(id: string): SpotifyTrack {
  return {
    id,
    name: `Song ${id}`,
    uri: `spotify:track:${id}`,
    duration_ms: 180_000,
    artists: [{ id: 'artist-id', name: 'Artist', uri: 'spotify:artist:artist-id' }],
    album: {
      id: 'album-id',
      name: 'Album',
      uri: 'spotify:album:album-id',
      images: [],
      artists: [],
    },
  };
}

async function initializePlayer() {
  await useSpotifyStore.getState().initialize();
}

beforeEach(() => {
  useSpotifyStore.getState().disconnect();
  useSpotifyStore.setState({
    isInitialized: false,
    isInitializing: false,
    connectionStatus: 'disconnected',
    sdkStatus: 'idle',
    deviceId: null,
    playbackState: null,
    playbackQueue: [],
    playbackQueueIndex: 0,
    playbackQueueWindowEnd: 0,
    isReorderingQueue: false,
    playbackError: null,
  });
  usePlaybackSourceStore.setState({ activeSource: null });
  vi.clearAllMocks();
});

describe('Spotify playback queue behavior', () => {
  it('starts a selected playlist song and can navigate to items before it', async () => {
    const queue = ['one', 'two', 'three', 'four'].map(makeTrack);
    await initializePlayer();

    await useSpotifyStore.getState().playTrack(queue[2], queue, 2, 'spotify:playlist:playlist-id');

    expect(startSpotifyPlayback).toHaveBeenCalledWith(
      ['spotify:track:three', 'spotify:track:four'],
      'device-id',
    );

    useSpotifyStore.setState({
      playbackState: {
        paused: false,
        position: 1000,
        duration: 180_000,
        track_window: { current_track: null },
      },
    });
    await useSpotifyStore.getState().playPrevious();

    expect(startSpotifyPlayback).toHaveBeenLastCalledWith(
      ['spotify:track:two', 'spotify:track:three', 'spotify:track:four'],
      'device-id',
      0,
    );
    expect(playerMock.previousTrack).not.toHaveBeenCalled();

    useSpotifyStore.setState({
      playbackState: {
        paused: false,
        position: 1000,
        duration: 180_000,
        track_window: { current_track: null },
      },
    });
    await useSpotifyStore.getState().playPrevious();

    expect(startSpotifyPlayback).toHaveBeenLastCalledWith(
      ['spotify:track:one', 'spotify:track:two', 'spotify:track:three', 'spotify:track:four'],
      'device-id',
      0,
    );
  });

  it('resumes playback at its current position after reordering upcoming songs', async () => {
    const queue = ['one', 'two', 'three', 'four', 'five'].map(makeTrack);
    await initializePlayer();
    await useSpotifyStore.getState().playTrack(queue[1], queue, 1);
    vi.mocked(startSpotifyPlayback).mockClear();
    playerMock.play.mockClear();
    useSpotifyStore.setState({
      playbackState: {
        paused: false,
        position: 45_000,
        duration: 180_000,
        track_window: { current_track: null },
      },
    });

    await useSpotifyStore.getState().reorderPlaybackQueue(3, 4);

    expect(startSpotifyPlayback).toHaveBeenCalledWith(
      [
        'spotify:track:two',
        'spotify:track:three',
        'spotify:track:five',
        'spotify:track:four',
      ],
      'device-id',
      45_000,
    );
    expect(playerMock.play).toHaveBeenCalledOnce();
    expect(useSpotifyStore.getState().playbackQueue.map(({ id }) => id)).toEqual([
      'one',
      'two',
      'three',
      'five',
      'four',
    ]);
  });
});
