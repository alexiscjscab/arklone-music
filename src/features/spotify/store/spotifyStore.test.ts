import { beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlaybackSourceStore } from '../../../core/player/playbackSourceStore';
import { useSpotifyStore } from './spotifyStore';
import {
  getPathFromNext,
  getSavedTracks,
  removeLibraryItem,
  saveLibraryItem,
  searchSpotifyCatalog,
  startSpotifyPlayback,
} from '../services/spotifyApi';
import type { SpotifySearchResults, SpotifyTrack } from '../types';

const { playerMock } = vi.hoisted(() => {
  type PlaybackTrack = {
    id: string | null;
    name: string;
    uri: string;
    artists: { name: string }[];
    album: { images: { url: string; height: number | null; width: number | null }[] };
  };
  type PlaybackState = {
    paused: boolean;
    position: number;
    duration: number;
    track_window: {
      current_track: PlaybackTrack | null;
      previous_tracks?: PlaybackTrack[];
      next_tracks?: PlaybackTrack[];
    };
  };

  return {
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
      getCurrentState: vi.fn(async (): Promise<PlaybackState | null> => null),
      seek: vi.fn(async () => {}),
      setVolume: vi.fn(async () => {}),
    },
  };
});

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
    searchResultsQuery: null,
    playbackQueue: [],
    playbackQueueSearchQuery: null,
    playbackQueueIndex: 0,
    playbackQueueWindowEnd: 0,
    isReorderingQueue: false,
    isLoadingMoreSearchTracks: false,
    playbackError: null,
  });
  usePlaybackSourceStore.setState({ activeSource: null });
  vi.clearAllMocks();
});

describe('Spotify playback queue behavior', () => {
  it('keeps the complete saved-track total from Spotify', async () => {
    const track = makeTrack('favorite');
    vi.mocked(getSavedTracks).mockResolvedValueOnce({
      items: [{ added_at: '2026-01-01T00:00:00Z', track }],
      next: 'https://api.spotify.com/v1/me/tracks?offset=20',
      total: 47,
    });

    await initializePlayer();

    expect(useSpotifyStore.getState().savedTracksTotal).toBe(47);
    expect(useSpotifyStore.getState().savedTracks).toEqual([track]);
    expect(useSpotifyStore.getState().savedTrackAddedAt[track.uri]).toBe('2026-01-01T00:00:00Z');
  });

  it('updates the complete saved-track total when favoriting and unfavoriting', async () => {
    const track = makeTrack('favorite');
    useSpotifyStore.setState({
      savedTracksTotal: 7,
      favoriteStatuses: { [track.uri]: false },
    });

    await useSpotifyStore.getState().toggleFavorite(track.uri, track);
    expect(saveLibraryItem).toHaveBeenCalledWith(track.uri);
    expect(useSpotifyStore.getState().savedTracksTotal).toBe(8);
    expect(useSpotifyStore.getState().savedTrackAddedAt[track.uri]).toBeTruthy();

    await useSpotifyStore.getState().toggleFavorite(track.uri, track);
    expect(removeLibraryItem).toHaveBeenCalledWith(track.uri);
    expect(useSpotifyStore.getState().savedTracksTotal).toBe(7);
    expect(useSpotifyStore.getState().savedTrackAddedAt[track.uri]).toBeUndefined();
  });

  it('adds a track after the active queue without interrupting playback', async () => {
    const currentTrack = makeTrack('current');
    const nextTrack = makeTrack('next');
    const finalTrack = makeTrack('final');
    await initializePlayer();
    await useSpotifyStore.getState().playTrack(currentTrack, [currentTrack, nextTrack], 0);
    useSpotifyStore.setState({
      playbackState: {
        paused: false,
        position: 32_000,
        duration: 180_000,
        track_window: {
          current_track: {
            id: currentTrack.id,
            name: currentTrack.name,
            uri: currentTrack.uri,
            artists: currentTrack.artists.map(({ name }) => ({ name })),
            album: { images: [] },
          },
        },
      },
    });
    const playbackRequestsBeforeAdding = vi.mocked(startSpotifyPlayback).mock.calls.length;

    useSpotifyStore.getState().addTrackToPlaybackQueue(finalTrack);

    expect(useSpotifyStore.getState().playbackQueue.map(({ uri }) => uri)).toEqual([
      currentTrack.uri,
      nextTrack.uri,
      finalTrack.uri,
    ]);
    expect(useSpotifyStore.getState().playbackQueueIndex).toBe(0);
    expect(vi.mocked(startSpotifyPlayback).mock.calls).toHaveLength(playbackRequestsBeforeAdding);

    useSpotifyStore.setState({
      playbackQueueIndex: 1,
      playbackState: {
        paused: false,
        position: 50_000,
        duration: 180_000,
        track_window: {
          current_track: {
            id: nextTrack.id,
            name: nextTrack.name,
            uri: nextTrack.uri,
            artists: nextTrack.artists.map(({ name }) => ({ name })),
            album: { images: [] },
          },
        },
      },
    });
    await useSpotifyStore.getState().playNext();

    expect(vi.mocked(startSpotifyPlayback)).toHaveBeenLastCalledWith(
      [finalTrack.uri],
      'device-id',
      0,
    );
    expect(useSpotifyStore.getState().playbackQueueIndex).toBe(2);
  });

  it('does not add duplicate tracks to the active queue', () => {
    const queuedTrack = makeTrack('queued');
    usePlaybackSourceStore.setState({ activeSource: 'spotify' });
    useSpotifyStore.setState({
      playbackQueue: [queuedTrack],
      playbackState: {
        paused: false,
        position: 1000,
        duration: 180_000,
        track_window: {
          current_track: {
            id: queuedTrack.id,
            name: queuedTrack.name,
            uri: queuedTrack.uri,
            artists: queuedTrack.artists.map(({ name }) => ({ name })),
            album: { images: [] },
          },
        },
      },
    });

    useSpotifyStore.getState().addTrackToPlaybackQueue(queuedTrack);

    expect(useSpotifyStore.getState().playbackQueue).toEqual([queuedTrack]);
  });

  it('loads more search tracks and appends the next page without duplicates', async () => {
    const firstTrack = makeTrack('first');
    const nextTrack = makeTrack('next');
    const emptyPage = { items: [], next: null, total: 0 };
    const nextResults: SpotifySearchResults = {
      tracks: { items: [nextTrack], next: null, total: 2 },
      albums: emptyPage,
      artists: emptyPage,
      playlists: emptyPage,
    };
    const currentResults: SpotifySearchResults = {
      tracks: {
        items: [firstTrack],
        next: 'https://api.spotify.com/v1/search?offset=20',
        total: 2,
      },
      albums: emptyPage,
      artists: emptyPage,
      playlists: emptyPage,
    };
    vi.mocked(getPathFromNext).mockReturnValue('/v1/search?offset=20');
    vi.mocked(searchSpotifyCatalog).mockResolvedValue(nextResults);
    useSpotifyStore.setState({ searchResults: currentResults });

    await useSpotifyStore.getState().loadMoreSearchTracks();

    expect(searchSpotifyCatalog).toHaveBeenCalledWith('', '/v1/search?offset=20');
    expect(useSpotifyStore.getState().searchResults?.tracks.items).toEqual([
      firstTrack,
      nextTrack,
    ]);
    expect(useSpotifyStore.getState().playbackQueue).toEqual([]);
  });

  it('uses the result count to paginate when Spotify omits the next link', async () => {
    const firstTrack = makeTrack('first');
    const nextTrack = makeTrack('next');
    const emptyPage = { items: [], next: null, total: 0 };
    const currentResults: SpotifySearchResults = {
      tracks: {
        items: [firstTrack],
        next: null,
        total: 381,
        limit: 5,
        offset: 0,
      },
      albums: emptyPage,
      artists: emptyPage,
      playlists: emptyPage,
    };
    const nextResults: SpotifySearchResults = {
      tracks: {
        items: [nextTrack],
        next: null,
        total: 381,
        limit: 5,
        offset: 5,
      },
      albums: emptyPage,
      artists: emptyPage,
      playlists: emptyPage,
    };
    vi.mocked(searchSpotifyCatalog).mockResolvedValue(nextResults);
    useSpotifyStore.setState({
      searchResults: currentResults,
      searchResultsQuery: 'flemita',
    });

    await useSpotifyStore.getState().loadMoreSearchTracks();

    expect(searchSpotifyCatalog).toHaveBeenCalledWith(
      '',
      '/v1/search?q=flemita&type=track&limit=5&offset=5',
    );
    expect(useSpotifyStore.getState().searchResults?.tracks.items).toEqual([
      firstTrack,
      nextTrack,
    ]);
  });

  it('extends the active queue when more tracks come from its search', async () => {
    const firstTrack = makeTrack('first');
    const nextTrack = makeTrack('next');
    const emptyPage = { items: [], next: null, total: 0 };
    const currentResults: SpotifySearchResults = {
      tracks: {
        items: [firstTrack],
        next: 'https://api.spotify.com/v1/search?offset=5',
        total: 2,
      },
      albums: emptyPage,
      artists: emptyPage,
      playlists: emptyPage,
    };
    const nextResults: SpotifySearchResults = {
      tracks: { items: [nextTrack], next: null, total: 2 },
      albums: emptyPage,
      artists: emptyPage,
      playlists: emptyPage,
    };
    vi.mocked(getPathFromNext).mockReturnValue('/v1/search?offset=5');
    vi.mocked(searchSpotifyCatalog).mockResolvedValue(nextResults);
    useSpotifyStore.setState({
      searchResults: currentResults,
      searchResultsQuery: 'flemita',
    });
    await initializePlayer();
    await useSpotifyStore.getState().playTrack(
      firstTrack,
      currentResults.tracks.items,
      0,
      undefined,
      'flemita',
    );
    const playbackRequestsBeforeLoadingMore = vi.mocked(startSpotifyPlayback).mock.calls.length;

    await useSpotifyStore.getState().loadMoreSearchTracks();

    expect(useSpotifyStore.getState().playbackQueue.map(({ uri }) => uri)).toEqual([
      firstTrack.uri,
      nextTrack.uri,
    ]);
    expect(useSpotifyStore.getState().playbackQueueIndex).toBe(0);
    expect(vi.mocked(startSpotifyPlayback).mock.calls).toHaveLength(playbackRequestsBeforeLoadingMore);
  });

  it('does not extend the active queue when it came from a different source', async () => {
    const searchTrack = makeTrack('search');
    const otherTrack = makeTrack('other');
    const nextTrack = makeTrack('next');
    const emptyPage = { items: [], next: null, total: 0 };
    const currentResults: SpotifySearchResults = {
      tracks: {
        items: [searchTrack],
        next: 'https://api.spotify.com/v1/search?offset=5',
        total: 2,
      },
      albums: emptyPage,
      artists: emptyPage,
      playlists: emptyPage,
    };
    vi.mocked(getPathFromNext).mockReturnValue('/v1/search?offset=5');
    vi.mocked(searchSpotifyCatalog).mockResolvedValue({
      tracks: { items: [nextTrack], next: null, total: 2 },
      albums: emptyPage,
      artists: emptyPage,
      playlists: emptyPage,
    });
    useSpotifyStore.setState({
      searchResults: currentResults,
      searchResultsQuery: 'flemita',
      playbackQueue: [otherTrack],
      playbackQueueIndex: 0,
    });

    await useSpotifyStore.getState().loadMoreSearchTracks();

    expect(useSpotifyStore.getState().playbackQueue).toEqual([otherTrack]);
  });

  it('updates the queue index when Spotify reports a track before the current index', async () => {
    const queue = ['one', 'two', 'three'].map(makeTrack);
    await initializePlayer();
    await useSpotifyStore.getState().playTrack(queue[2], queue, 2);
    playerMock.getCurrentState.mockResolvedValue({
      paused: false,
      position: 1000,
      duration: 180_000,
      track_window: {
        current_track: {
          id: 'two',
          name: 'Song two',
          uri: 'spotify:track:two',
          artists: [{ name: 'Artist' }],
          album: { images: [] },
        },
      },
    });

    await useSpotifyStore.getState().syncPlaybackState();

    expect(useSpotifyStore.getState().playbackQueueIndex).toBe(1);
  });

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
        position: 60_000,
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

  it('removes an upcoming song and resumes the remaining queue at the same position', async () => {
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

    await useSpotifyStore.getState().removeUpcomingTrack(3);

    expect(startSpotifyPlayback).toHaveBeenCalledWith(
      [
        'spotify:track:two',
        'spotify:track:three',
        'spotify:track:five',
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
    ]);
  });

  it('does not remove the currently playing or a previous song from the queue', async () => {
    const queue = ['one', 'two', 'three'].map(makeTrack);
    await initializePlayer();
    await useSpotifyStore.getState().playTrack(queue[1], queue, 1);
    vi.mocked(startSpotifyPlayback).mockClear();

    await useSpotifyStore.getState().removeUpcomingTrack(1);
    await useSpotifyStore.getState().removeUpcomingTrack(0);

    expect(startSpotifyPlayback).not.toHaveBeenCalled();
    expect(useSpotifyStore.getState().playbackQueue).toEqual(queue);
  });
});
