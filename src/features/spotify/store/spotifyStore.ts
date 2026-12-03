import { create } from 'zustand';
import {
  clearPlaybackSource,
  registerPlaybackSource,
  startPlaybackSource,
  usePlaybackSourceStore,
} from '../../../core/player/playbackSourceStore';
import {
  getCurrentPlaylists,
  getCurrentProfile,
  getFollowedArtists,
  getPathFromNext,
  getSavedAlbums,
  getSavedTracks,
  addSpotifyPlaylistItems,
  checkLibraryItems,
  createSpotifyPlaylist,
  removeLibraryItem,
  saveLibraryItem,
  searchSpotifyCatalog,
  SpotifyApiError,
  startSpotifyContext,
  startSpotifyPlayback,
} from '../services/spotifyApi';
import { spotifyAuthService } from '../services/spotifyAuthService';
import { SpotifyPlayerEngine } from '../services/spotifyPlayerEngine';
import type {
  SpotifyAlbum,
  SpotifyArtist,
  SpotifyLibraryItem,
  SpotifyPlaybackState,
  SpotifyPlaylist,
  SpotifyProfile,
  SpotifySavedAlbum,
  SpotifySavedTrack,
  SpotifySearchResults,
  SpotifyTrack,
} from '../types';

type SpotifyConnectionStatus = 'disconnected' | 'connected';
type SpotifySdkStatus = 'idle' | 'connecting' | 'ready' | 'error';
const MAX_PLAYBACK_BATCH_SIZE = 100;

interface SpotifyState {
  isConfigured: boolean;
  isInitializing: boolean;
  isInitialized: boolean;
  isLoadingMorePlaylists: boolean;
  isLoadingMoreSearchTracks: boolean;
  isLoadingMoreSavedTracks: boolean;
  isSearching: boolean;
  connectionStatus: SpotifyConnectionStatus;
  sdkStatus: SpotifySdkStatus;
  profile: SpotifyProfile | null;
  playlists: SpotifyPlaylist[];
  playlistsNext: string | null;
  savedTracks: SpotifyTrack[];
  savedTracksTotal: number;
  savedTrackAddedAt: Record<string, string>;
  savedTracksNext: string | null;
  savedAlbums: SpotifyAlbum[];
  followedArtists: SpotifyArtist[];
  favoriteStatuses: Record<string, boolean>;
  favoriteActionUris: string[];
  isCreatingPlaylist: boolean;
  searchResults: SpotifySearchResults | null;
  searchResultsQuery: string | null;
  playbackState: SpotifyPlaybackState | null;
  playbackQueue: SpotifyTrack[];
  playbackQueueSearchQuery: string | null;
  playbackQueueIndex: number;
  playbackQueueWindowEnd: number;
  isReorderingQueue: boolean;
  volume: number;
  deviceId: string | null;
  spotifyError: string | null;
  playbackError: string | null;
  initialize: () => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => void;
  loadMorePlaylists: () => Promise<void>;
  loadMoreSearchTracks: () => Promise<void>;
  loadMoreSavedTracks: () => Promise<void>;
  search: (query: string) => Promise<void>;
  refreshFavoriteStatuses: (uris: string[]) => Promise<void>;
  playTrack: (
    track: SpotifyTrack,
    queue?: SpotifyTrack[],
    queueIndex?: number,
    contextUri?: string,
    searchQuery?: string,
  ) => Promise<void>;
  toggleFavorite: (uri: string, item: SpotifyLibraryItem) => Promise<void>;
  createPlaylist: (name: string) => Promise<SpotifyPlaylist | null>;
  addTracksToPlaylist: (playlistId: string, uris: string[]) => Promise<void>;
  playContext: (contextUri: string, queue?: SpotifyTrack[]) => Promise<void>;
  addTrackToPlaybackQueue: (track: SpotifyTrack) => void;
  reorderPlaybackQueue: (fromIndex: number, toIndex: number) => Promise<void>;
  removeUpcomingTrack: (index: number) => Promise<void>;
  togglePlayback: () => Promise<void>;
  playNext: () => Promise<void>;
  playPrevious: () => Promise<void>;
  syncPlaybackState: () => Promise<void>;
  seek: (positionSeconds: number) => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  clearSpotifyError: () => void;
}

let playerEngine: SpotifyPlayerEngine | null = null;
let initializationPromise: Promise<void> | null = null;
let searchRequestId = 0;
let isAutoAdvancingQueue = false;

registerPlaybackSource('spotify', async () => {
  await playerEngine?.pause();
});

function getUserFacingError(error: unknown) {
  if (error instanceof SpotifyApiError && error.status === 429) {
    const delay = error.retryAfterSeconds;
    return delay && Number.isFinite(delay)
      ? `Spotify limitó temporalmente las solicitudes. Intenta de nuevo en ${delay} segundos.`
      : 'Spotify limitó temporalmente las solicitudes. Espera un momento e intenta de nuevo.';
  }

  if (error instanceof SpotifyApiError && error.status === 403) {
    return 'Spotify rechazó el acceso. Revisa los permisos y la lista de usuarios permitidos; si conectaste la cuenta antes, desconéctala y vuelve a conectarla para autorizar los permisos nuevos.';
  }

  if (error instanceof SpotifyApiError && error.status === 401) {
    return 'La sesión de Spotify venció. Desconecta y vuelve a conectar tu cuenta.';
  }

  return error instanceof Error ? error.message : 'Ocurrió un error inesperado al conectar con Spotify.';
}

function getNextSearchTracksPath(query: string | null, results: SpotifySearchResults) {
  const page = results.tracks;
  if (page.next) {
    return getPathFromNext(page.next);
  }

  const nextOffset = page.offset !== undefined
    ? page.offset + (page.limit ?? 5)
    : page.items.length;
  if (!query || nextOffset >= page.total || nextOffset >= 1000) {
    return null;
  }

  const parameters = new URLSearchParams({
    q: query,
    type: 'track',
    limit: String(page.limit ?? 5),
    offset: String(nextOffset),
  });
  return `/v1/search?${parameters.toString()}`;
}

function getFavoriteStatuses(
  playlists: SpotifyPlaylist[],
  savedTracks: SpotifyTrack[],
  savedAlbums: SpotifyAlbum[],
  followedArtists: SpotifyArtist[],
) {
  const statuses: Record<string, boolean> = {};

  for (const item of [...playlists, ...savedTracks, ...savedAlbums, ...followedArtists]) {
    statuses[item.uri] = true;
  }

  return statuses;
}

function getPlaybackQueueIndex(
  playbackState: SpotifyPlaybackState | null,
  queue: SpotifyTrack[],
  currentIndex: number,
) {
  const currentTrackUri = playbackState?.track_window.current_track?.uri;
  if (!currentTrackUri) {
    return -1;
  }

  let closestIndex = -1;
  for (let index = 0; index < queue.length; index += 1) {
    if (
      queue[index].uri === currentTrackUri
      && (
        closestIndex < 0
        || Math.abs(index - currentIndex) < Math.abs(closestIndex - currentIndex)
      )
    ) {
      closestIndex = index;
    }
  }
  return closestIndex;
}

async function loadSpotifyLibrary() {
  const profile = await getCurrentProfile();
  const [playlistResult, albumResult, trackResult, artistResult] = await Promise.allSettled([
    getCurrentPlaylists(),
    getSavedAlbums(),
    getSavedTracks(),
    getFollowedArtists(),
  ]);
  const playlistPage = playlistResult.status === 'fulfilled' ? playlistResult.value : null;
  const albumPage = albumResult.status === 'fulfilled' ? albumResult.value : null;
  const trackPage = trackResult.status === 'fulfilled' ? trackResult.value : null;
  const artistPage = artistResult.status === 'fulfilled' ? artistResult.value : null;
  const savedTracks = trackPage?.items.flatMap((item: SpotifySavedTrack) => (
    item.track ? [item.track] : []
  )) ?? [];
  const savedTrackAddedAt = Object.fromEntries(
    trackPage?.items.flatMap((item: SpotifySavedTrack) => (
      item.track ? [[item.track.uri, item.added_at]] : []
    )) ?? [],
  );
  const failures = [playlistResult, albumResult, trackResult, artistResult]
    .filter((result) => result.status === 'rejected');

  return {
    profile,
    playlists: playlistPage?.items ?? [],
    playlistsNext: playlistPage?.next ?? null,
    savedAlbums: albumPage?.items.map((item: SpotifySavedAlbum) => item.album) ?? [],
    savedTracks,
    savedTracksTotal: trackPage?.total ?? savedTracks.length,
    savedTrackAddedAt,
    savedTracksNext: trackPage?.next ?? null,
    followedArtists: artistPage?.artists.items ?? [],
    error: failures.length > 0 && failures[0].status === 'rejected'
      ? getUserFacingError(failures[0].reason)
      : null,
  };
}

function createPlayerEngine() {
  const engine = new SpotifyPlayerEngine();
  playerEngine = engine;

  return engine.connect({
    onReady: (deviceId) => {
      if (playerEngine === engine) {
        useSpotifyStore.setState({ deviceId, sdkStatus: 'ready', playbackError: null });
      }
    },
    onStateChange: (playbackState) => {
      if (playerEngine === engine) {
        useSpotifyStore.setState((state) => {
          const currentQueueIndex = getPlaybackQueueIndex(
            playbackState,
            state.playbackQueue,
            state.playbackQueueIndex,
          );

          return {
            playbackState,
            ...(currentQueueIndex >= 0 ? { playbackQueueIndex: currentQueueIndex } : {}),
          };
        });
      }
    },
    onError: (message) => {
      if (playerEngine === engine) {
        useSpotifyStore.setState({ sdkStatus: 'error', playbackError: message });
      }
    },
  });
}

export const useSpotifyStore = create<SpotifyState>((set, get) => {
  async function startQueueAt(index: number, positionMs = 0, activatePlayer = true) {
    const state = get();
    const engine = playerEngine;
    const deviceId = state.deviceId;

    if (!deviceId || !engine) {
      throw new Error('El reproductor de Spotify todavía está iniciándose. Intenta de nuevo en un momento.');
    }

    const batch = state.playbackQueue.slice(index, index + MAX_PLAYBACK_BATCH_SIZE);
    if (batch.length === 0) {
      return;
    }

    const activation = activatePlayer ? engine.activateElement() : Promise.resolve();
    await startPlaybackSource('spotify', async () => {
      await startSpotifyPlayback(batch.map(({ uri }) => uri), deviceId, positionMs);
      await activation;
    });
    set({
      playbackQueueIndex: index,
      playbackQueueWindowEnd: index + batch.length,
      playbackError: null,
    });
  }

  return ({
  isConfigured: spotifyAuthService.isConfigured,
  isInitializing: false,
  isInitialized: false,
  isLoadingMorePlaylists: false,
  isLoadingMoreSearchTracks: false,
  isLoadingMoreSavedTracks: false,
  isSearching: false,
  connectionStatus: 'disconnected',
  sdkStatus: 'idle',
  profile: null,
  playlists: [],
  playlistsNext: null,
  savedTracks: [],
  savedTracksTotal: 0,
  savedTrackAddedAt: {},
  savedTracksNext: null,
  savedAlbums: [],
  followedArtists: [],
  favoriteStatuses: {},
  favoriteActionUris: [],
  isCreatingPlaylist: false,
  searchResults: null,
  searchResultsQuery: null,
  playbackState: null,
  playbackQueue: [],
  playbackQueueSearchQuery: null,
  playbackQueueIndex: 0,
  playbackQueueWindowEnd: 0,
  isReorderingQueue: false,
  volume: 0.8,
  deviceId: null,
  spotifyError: null,
  playbackError: null,
  initialize: async () => {
    if (get().isInitialized) {
      return;
    }

    if (initializationPromise) {
      return initializationPromise;
    }

    set({ isInitializing: true, spotifyError: null });
    initializationPromise = (async () => {
      try {
        const callbackHandled = await spotifyAuthService.handleAuthorizationCallback();
        const accessToken = callbackHandled
          ? await spotifyAuthService.getAccessToken()
          : await spotifyAuthService.restoreSession();

        if (!accessToken) {
          set({ isInitialized: true, connectionStatus: 'disconnected' });
          return;
        }

        set({ connectionStatus: 'connected' });
        const library = await loadSpotifyLibrary();
        set({
          profile: library.profile,
          playlists: library.playlists,
          playlistsNext: library.playlistsNext,
          savedTracks: library.savedTracks,
          savedTracksTotal: library.savedTracksTotal,
          savedTrackAddedAt: library.savedTrackAddedAt,
          savedTracksNext: library.savedTracksNext,
          savedAlbums: library.savedAlbums,
          followedArtists: library.followedArtists,
          favoriteStatuses: getFavoriteStatuses(
            library.playlists,
            library.savedTracks,
            library.savedAlbums,
            library.followedArtists,
          ),
          spotifyError: library.error,
        });

        set({ sdkStatus: 'connecting', playbackError: null });
        try {
          await createPlayerEngine();
        } catch (error) {
          playerEngine = null;
          set({
            sdkStatus: 'error',
            playbackError: getUserFacingError(error),
          });
        }
      } catch (error) {
        set({
          connectionStatus: 'disconnected',
          spotifyError: getUserFacingError(error),
        });
      } finally {
        set({ isInitialized: true, isInitializing: false });
        initializationPromise = null;
      }
    })();

    return initializationPromise;
  },
  connect: async () => {
    set({ spotifyError: null });

    try {
      await spotifyAuthService.startAuthorization();
    } catch (error) {
      set({ spotifyError: getUserFacingError(error) });
    }
  },
  disconnect: () => {
    searchRequestId += 1;
    playerEngine?.disconnect();
    playerEngine = null;
    clearPlaybackSource('spotify');
    spotifyAuthService.disconnect();
    set({
      isInitialized: true,
      connectionStatus: 'disconnected',
      isSearching: false,
      isLoadingMoreSearchTracks: false,
      isLoadingMoreSavedTracks: false,
      sdkStatus: 'idle',
      profile: null,
      playlists: [],
      playlistsNext: null,
      savedTracks: [],
      savedTracksTotal: 0,
      savedTrackAddedAt: {},
      savedTracksNext: null,
      savedAlbums: [],
      followedArtists: [],
      favoriteStatuses: {},
      favoriteActionUris: [],
      isCreatingPlaylist: false,
      searchResults: null,
      searchResultsQuery: null,
      playbackState: null,
      playbackQueue: [],
      playbackQueueSearchQuery: null,
      playbackQueueIndex: 0,
      playbackQueueWindowEnd: 0,
      isReorderingQueue: false,
      volume: 0.8,
      deviceId: null,
      spotifyError: null,
      playbackError: null,
    });
  },
  loadMorePlaylists: async () => {
    const next = get().playlistsNext;

    if (!next || get().isLoadingMorePlaylists) {
      return;
    }

    set({ isLoadingMorePlaylists: true, spotifyError: null });

    try {
      const page = await getCurrentPlaylists(getPathFromNext(next));
      set((state) => ({
        playlists: [
          ...state.playlists,
          ...page.items.filter((item) => !state.playlists.some(({ id }) => id === item.id)),
        ],
        playlistsNext: page.next,
        favoriteStatuses: {
          ...state.favoriteStatuses,
          ...Object.fromEntries(page.items.map(({ uri }) => [uri, true])),
        },
      }));
    } catch (error) {
      set({ spotifyError: getUserFacingError(error) });
    } finally {
      set({ isLoadingMorePlaylists: false });
    }
  },
  loadMoreSavedTracks: async () => {
    const next = get().savedTracksNext;

    if (!next || get().isLoadingMoreSavedTracks) {
      return;
    }

    set({ isLoadingMoreSavedTracks: true, spotifyError: null });

    try {
      const page = await getSavedTracks(getPathFromNext(next));
      set((state) => {
        const pageTracks = page.items.flatMap((item) => item.track ? [item.track] : []);
        const newTracks = pageTracks.filter(
          (track) => !state.savedTracks.some(({ uri }) => uri === track.uri),
        );

        return {
          savedTracks: [...state.savedTracks, ...newTracks],
          savedTracksTotal: page.total,
          savedTrackAddedAt: {
            ...state.savedTrackAddedAt,
            ...Object.fromEntries(page.items.flatMap((item) => (
              item.track ? [[item.track.uri, item.added_at]] : []
            ))),
          },
          savedTracksNext: page.next,
          favoriteStatuses: {
            ...state.favoriteStatuses,
            ...Object.fromEntries(pageTracks.map(({ uri }) => [uri, true])),
          },
        };
      });
    } catch (error) {
      set({ spotifyError: getUserFacingError(error) });
    } finally {
      set({ isLoadingMoreSavedTracks: false });
    }
  },
  search: async (query) => {
    const normalizedQuery = query.trim();
    const requestId = ++searchRequestId;

    if (!normalizedQuery) {
      set({
        searchResults: null,
        searchResultsQuery: null,
        spotifyError: null,
        isSearching: false,
        isLoadingMoreSearchTracks: false,
      });
      return;
    }

    set({ isSearching: true, isLoadingMoreSearchTracks: false, spotifyError: null });

    try {
      const searchResults = await searchSpotifyCatalog(normalizedQuery);
      if (requestId === searchRequestId) {
        set({ searchResults, searchResultsQuery: normalizedQuery });
        const uris = [
          ...searchResults.tracks.items,
          ...searchResults.albums.items,
          ...searchResults.artists.items,
          ...searchResults.playlists.items,
        ].map(({ uri }) => uri);

        await get().refreshFavoriteStatuses(uris);
      }
    } catch (error) {
      if (requestId === searchRequestId) {
        set({ spotifyError: getUserFacingError(error) });
      }
    } finally {
      if (requestId === searchRequestId) {
        set({ isSearching: false });
      }
    }
  },
  loadMoreSearchTracks: async () => {
    const state = get();
    const results = state.searchResults;
    const nextPath = results
      ? getNextSearchTracksPath(state.searchResultsQuery, results)
      : null;
    if (!results || !nextPath || get().isLoadingMoreSearchTracks) {
      return;
    }

    const requestId = searchRequestId;
    const next = results.tracks.next;
    set({ isLoadingMoreSearchTracks: true, spotifyError: null });

    try {
      const page = await searchSpotifyCatalog('', nextPath);
      if (requestId !== searchRequestId) {
        return;
      }

      const currentResults = get().searchResults;
      if (!currentResults || currentResults.tracks.next !== next) {
        return;
      }

      const state = get();
      const existingUris = new Set(currentResults.tracks.items.map(({ uri }) => uri));
      const newTracks = page.tracks.items.filter(({ uri }) => {
        if (existingUris.has(uri)) {
          return false;
        }

        existingUris.add(uri);
        return true;
      });
      const shouldExtendPlaybackQueue = (
        state.playbackQueueSearchQuery !== null
        && state.playbackQueueSearchQuery === state.searchResultsQuery
      );
      const queuedUris = new Set(state.playbackQueue.map(({ uri }) => uri));
      const queueTracksToAppend = shouldExtendPlaybackQueue
        ? newTracks.filter(({ uri, is_playable }) => {
          if (is_playable === false || queuedUris.has(uri)) {
            return false;
          }

          queuedUris.add(uri);
          return true;
        })
        : [];
      set({
        searchResults: {
          ...currentResults,
          tracks: {
            ...page.tracks,
            items: [...currentResults.tracks.items, ...newTracks],
          },
        },
        ...(shouldExtendPlaybackQueue
          ? { playbackQueue: [...state.playbackQueue, ...queueTracksToAppend] }
          : {}),
      });
      await get().refreshFavoriteStatuses(newTracks.map(({ uri }) => uri));
    } catch (error) {
      if (requestId === searchRequestId) {
        set({ spotifyError: getUserFacingError(error) });
      }
    } finally {
      if (requestId === searchRequestId) {
        set({ isLoadingMoreSearchTracks: false });
      }
    }
  },
  refreshFavoriteStatuses: async (uris) => {
    const uniqueUris = [...new Set(uris)];
    if (uniqueUris.length === 0) {
      return;
    }

    try {
      const statuses = await checkLibraryItems(uniqueUris);
      if (statuses.length !== uniqueUris.length) {
        throw new Error('Spotify devolvió estados de favoritos incompletos.');
      }

      set((state) => ({
        favoriteStatuses: {
          ...state.favoriteStatuses,
          ...Object.fromEntries(uniqueUris.map((uri, index) => [uri, statuses[index]])),
        },
      }));
    } catch (error) {
      set({ spotifyError: getUserFacingError(error) });
    }
  },
  playTrack: async (track, queue, queueIndex, contextUri, searchQuery) => {
    const deviceId = get().deviceId;
    const engine = playerEngine;

    if (!deviceId || !engine) {
      set({ playbackError: 'El reproductor de Spotify todavía está iniciándose. Intenta de nuevo en un momento.' });
      return;
    }

    if (track.is_playable === false) {
      set({ playbackError: 'Esta canción no se puede reproducir en tu región o cuenta.' });
      return;
    }

    const queueTracks = (queue?.length ? queue : [track])
      .filter(({ uri, is_playable }) => Boolean(uri) && is_playable !== false);
    const selectedIndex = queueIndex !== undefined && queue?.[queueIndex]?.uri === track.uri
      ? queue.slice(0, queueIndex).filter(
        ({ uri, is_playable }) => Boolean(uri) && is_playable !== false,
      ).length
      : queueTracks.findIndex(({ uri }) => uri === track.uri);

    if (selectedIndex < 0) {
      set({ playbackError: 'No se encontró la canción elegida en la cola de reproducción.' });
      return;
    }

    try {
      const activation = engine.activateElement();
      set({
        playbackQueue: queueTracks,
        playbackQueueSearchQuery: searchQuery ?? null,
        playbackQueueIndex: selectedIndex,
        playbackQueueWindowEnd: selectedIndex + MAX_PLAYBACK_BATCH_SIZE,
        playbackError: null,
      });
      await startPlaybackSource('spotify', async () => {
        if (contextUri && queueTracks.length > MAX_PLAYBACK_BATCH_SIZE) {
          await startSpotifyContext(contextUri, deviceId, track.uri);
        } else {
          await startSpotifyPlayback(
            queueTracks.slice(selectedIndex, selectedIndex + MAX_PLAYBACK_BATCH_SIZE).map(({ uri }) => uri),
            deviceId,
          );
        }
        await activation;
      });
      set({
        playbackQueueWindowEnd: contextUri && queueTracks.length > MAX_PLAYBACK_BATCH_SIZE
          ? queueTracks.length
          : Math.min(selectedIndex + MAX_PLAYBACK_BATCH_SIZE, queueTracks.length),
      });
    } catch (error) {
      set({ playbackError: getUserFacingError(error) });
    }
  },
  toggleFavorite: async (uri, item) => {
    if (get().favoriteActionUris.includes(uri)) {
      return;
    }

    const isSaved = get().favoriteStatuses[uri] ?? false;
    set((state) => ({
      favoriteActionUris: [...state.favoriteActionUris, uri],
      spotifyError: null,
    }));

    try {
      if (isSaved) {
        await removeLibraryItem(uri);
      } else {
        await saveLibraryItem(uri);
      }

      const itemType = uri.split(':')[1];
      set((state) => {
        const favoriteStatuses = { ...state.favoriteStatuses, [uri]: !isSaved };

        if (itemType === 'track' && 'album' in item) {
          const savedTrackAddedAt = { ...state.savedTrackAddedAt };
          if (isSaved) {
            delete savedTrackAddedAt[uri];
          } else if (!state.savedTracks.some((track) => track.uri === uri)) {
            savedTrackAddedAt[uri] = new Date().toISOString();
          }

          return {
            favoriteStatuses,
            savedTrackAddedAt,
            savedTracks: isSaved
              ? state.savedTracks.filter((track) => track.uri !== uri)
              : state.savedTracks.some((track) => track.uri === uri)
                ? state.savedTracks
                : [...state.savedTracks, item],
            savedTracksTotal: isSaved
              ? Math.max(0, state.savedTracksTotal - 1)
              : state.savedTracks.some((track) => track.uri === uri)
                ? state.savedTracksTotal
                : state.savedTracksTotal + 1,
          };
        }

        if (itemType === 'album' && 'artists' in item && 'images' in item && !('duration_ms' in item)) {
          return {
            favoriteStatuses,
            savedAlbums: isSaved
              ? state.savedAlbums.filter((album) => album.uri !== uri)
              : state.savedAlbums.some((album) => album.uri === uri)
                ? state.savedAlbums
                : [...state.savedAlbums, item],
          };
        }

        if (itemType === 'artist' && !('artists' in item) && !('external_urls' in item)) {
          return {
            favoriteStatuses,
            followedArtists: isSaved
              ? state.followedArtists.filter((artist) => artist.uri !== uri)
              : state.followedArtists.some((artist) => artist.uri === uri)
                ? state.followedArtists
                : [...state.followedArtists, item],
          };
        }

        if (itemType === 'playlist' && 'external_urls' in item) {
          return {
            favoriteStatuses,
            playlists: isSaved
              ? state.playlists.filter((playlist) => playlist.uri !== uri)
              : state.playlists.some((playlist) => playlist.uri === uri)
                ? state.playlists
                : [...state.playlists, item],
          };
        }

        return { favoriteStatuses };
      });
    } catch (error) {
      set({ spotifyError: getUserFacingError(error) });
    } finally {
      set((state) => ({
        favoriteActionUris: state.favoriteActionUris.filter((activeUri) => activeUri !== uri),
      }));
    }
  },
  createPlaylist: async (name) => {
    const normalizedName = name.trim();
    if (!normalizedName) {
      set({ spotifyError: 'Escribe un nombre para la playlist.' });
      return null;
    }

    set({ isCreatingPlaylist: true, spotifyError: null });
    try {
      const playlist = await createSpotifyPlaylist(normalizedName);
      set((state) => ({
        playlists: [playlist, ...state.playlists.filter(({ uri }) => uri !== playlist.uri)],
        favoriteStatuses: { ...state.favoriteStatuses, [playlist.uri]: true },
      }));
      return playlist;
    } catch (error) {
      set({ spotifyError: getUserFacingError(error) });
      return null;
    } finally {
      set({ isCreatingPlaylist: false });
    }
  },
  addTracksToPlaylist: async (playlistId, uris) => {
    const uniqueUris = [...new Set(uris)].filter((uri) => uri.startsWith('spotify:track:'));
    if (uniqueUris.length === 0) {
      set({ spotifyError: 'Selecciona al menos una canción para agregar.' });
      return;
    }

    set({ spotifyError: null });
    try {
      await addSpotifyPlaylistItems(playlistId, uniqueUris);
      set((state) => ({
        playlists: state.playlists.map((playlist) => (
          playlist.id === playlistId
            ? {
              ...playlist,
              tracks: { total: (playlist.tracks?.total ?? 0) + uniqueUris.length },
            }
            : playlist
        )),
      }));
    } catch (error) {
      set({ spotifyError: getUserFacingError(error) });
    }
  },
  playContext: async (contextUri, queue) => {
    const deviceId = get().deviceId;
    const engine = playerEngine;

    if (!deviceId || !engine) {
      set({ playbackError: 'El reproductor de Spotify todavía está iniciándose. Intenta de nuevo en un momento.' });
      return;
    }

    set({ playbackError: null });

    try {
      const activation = engine.activateElement();
      await startPlaybackSource('spotify', async () => {
        await startSpotifyContext(contextUri, deviceId);
        await activation;
      });
      set({
        playbackQueue: queue ?? [],
        playbackQueueSearchQuery: null,
        playbackQueueIndex: 0,
        playbackQueueWindowEnd: queue?.length ?? 0,
      });
    } catch (error) {
      set({ playbackError: getUserFacingError(error) });
    }
  },
  addTrackToPlaybackQueue: (track) => {
    const state = get();
    const currentTrackUri = state.playbackState?.track_window.current_track?.uri;
    const currentTrackIndex = currentTrackUri
      ? state.playbackQueue.findIndex(({ uri }) => uri === currentTrackUri)
      : -1;

    if (
      usePlaybackSourceStore.getState().activeSource !== 'spotify'
      || currentTrackIndex < 0
    ) {
      set({
        playbackError: 'Reproduce una canción de Spotify desde una lista para poder agregar temas a la cola.',
      });
      return;
    }

    if (track.is_playable === false) {
      set({ playbackError: 'Esta canción no se puede reproducir en tu región o cuenta.' });
      return;
    }

    if (state.playbackQueue.some(({ uri }) => uri === track.uri)) {
      return;
    }

    set({
      playbackQueue: [...state.playbackQueue, track],
      playbackError: null,
    });
  },
  reorderPlaybackQueue: async (fromIndex, toIndex) => {
    const state = get();
    const currentIndex = state.playbackQueueIndex;
    const currentTrack = state.playbackQueue[currentIndex];
    const deviceId = state.deviceId;
    const engine = playerEngine;

    if (state.isReorderingQueue) {
      return;
    }

    if (!currentTrack || !deviceId || !engine) {
      set({ playbackError: 'No se pudo actualizar la cola de Spotify porque el reproductor no está disponible.' });
      return;
    }

    if (
      fromIndex <= currentIndex
      || toIndex <= currentIndex
      || fromIndex >= state.playbackQueue.length
      || toIndex >= state.playbackQueue.length
      || fromIndex === toIndex
    ) {
      return;
    }

    const queue = [...state.playbackQueue];
    const [movedTrack] = queue.splice(fromIndex, 1);
    queue.splice(toIndex, 0, movedTrack);
    const shouldResumePlayback = state.playbackState?.paused !== true;
    set({ playbackQueue: queue, isReorderingQueue: true, playbackError: null });

    try {
      await startQueueAt(currentIndex, state.playbackState?.position ?? 0, false);
    } catch (error) {
      set({ playbackQueue: state.playbackQueue, playbackError: getUserFacingError(error) });
      set({ isReorderingQueue: false });
      return;
    }

    try {
      if (shouldResumePlayback) {
        await engine.play();
      } else {
        await engine.pause();
      }
    } catch (error) {
      set({ playbackError: getUserFacingError(error) });
    } finally {
      set({ isReorderingQueue: false });
    }
  },
  removeUpcomingTrack: async (index) => {
    const state = get();
    const currentIndex = state.playbackQueueIndex;
    const currentTrack = state.playbackQueue[currentIndex];
    const deviceId = state.deviceId;
    const engine = playerEngine;

    if (state.isReorderingQueue) {
      return;
    }

    if (!currentTrack || !deviceId || !engine) {
      set({ playbackError: 'No se pudo actualizar la cola de Spotify porque el reproductor no está disponible.' });
      return;
    }

    if (
      !Number.isInteger(index)
      || index <= currentIndex
      || index >= state.playbackQueue.length
    ) {
      return;
    }

    const queue = [...state.playbackQueue];
    queue.splice(index, 1);
    const shouldResumePlayback = state.playbackState?.paused !== true;
    set({ playbackQueue: queue, isReorderingQueue: true, playbackError: null });

    try {
      await startQueueAt(currentIndex, state.playbackState?.position ?? 0, false);
    } catch (error) {
      set({
        playbackQueue: state.playbackQueue,
        playbackError: getUserFacingError(error),
      });
      set({ isReorderingQueue: false });
      return;
    }

    try {
      if (shouldResumePlayback) {
        await engine.play();
      } else {
        await engine.pause();
      }
    } catch (error) {
      set({ playbackError: getUserFacingError(error) });
    } finally {
      set({ isReorderingQueue: false });
    }
  },
  togglePlayback: async () => {
    const engine = playerEngine;

    if (!engine) {
      set({ playbackError: 'El reproductor de Spotify no está disponible.' });
      return;
    }

    try {
      if (get().playbackState?.paused) {
        const activation = engine.activateElement();
        await startPlaybackSource('spotify', async () => {
          await engine.play();
          await activation;
        });
      } else {
        await engine.pause();
      }
    } catch (error) {
      set({ playbackError: getUserFacingError(error) });
    }
  },
  playNext: async () => {
    if (!playerEngine) {
      return;
    }

    try {
      const { playbackQueue, playbackQueueIndex, playbackQueueWindowEnd } = get();
      const nextIndex = playbackQueueIndex + 1;
      if (nextIndex < playbackQueue.length && nextIndex >= playbackQueueWindowEnd) {
        await startQueueAt(nextIndex);
      } else {
        await playerEngine.nextTrack();
      }
    } catch (error) {
      set({ playbackError: getUserFacingError(error) });
    }
  },
  playPrevious: async () => {
    if (!playerEngine) {
      return;
    }

    try {
      const { playbackQueue, playbackQueueIndex } = get();
      if (playbackQueue.length > 0 && playbackQueueIndex > 0) {
        await startQueueAt(playbackQueueIndex - 1);
      } else if (playbackQueue.length > 0) {
        await startQueueAt(0);
      } else {
        await playerEngine.previousTrack();
      }
    } catch (error) {
      set({ playbackError: getUserFacingError(error) });
    }
  },
  syncPlaybackState: async () => {
    const engine = playerEngine;
    if (!engine) {
      return;
    }

    try {
      const playbackState = await engine.getCurrentState();
      if (playerEngine === engine) {
        const previousPlaybackState = get().playbackState;
        const {
          playbackQueueIndex,
          playbackQueueWindowEnd,
          playbackQueue,
        } = get();
        const reportedQueueIndex = getPlaybackQueueIndex(
          playbackState,
          playbackQueue,
          playbackQueueIndex,
        );
        const currentQueueIndex = reportedQueueIndex >= 0
          ? reportedQueueIndex
          : playbackQueueIndex;
        set({
          playbackState,
          ...(reportedQueueIndex >= 0 ? { playbackQueueIndex: reportedQueueIndex } : {}),
        });

        const reachedBatchEnd = currentQueueIndex + 1 >= playbackQueueWindowEnd
          && currentQueueIndex + 1 < playbackQueue.length;
        const justFinishedTrack = playbackState?.paused
          && previousPlaybackState
          && !previousPlaybackState.paused
          && previousPlaybackState.duration > 0
          && previousPlaybackState.position >= previousPlaybackState.duration - 1500;

        if (reachedBatchEnd && justFinishedTrack && !isAutoAdvancingQueue) {
          isAutoAdvancingQueue = true;
          try {
            await startQueueAt(currentQueueIndex + 1, 0, false);
          } catch (error) {
            set({ playbackError: getUserFacingError(error) });
          } finally {
            isAutoAdvancingQueue = false;
          }
        }
      }
    } catch (error) {
      if (playerEngine === engine) {
        set({ playbackError: getUserFacingError(error) });
      }
    }
  },
  seek: async (positionSeconds) => {
    if (!playerEngine) {
      return;
    }

    try {
      await playerEngine.seek(positionSeconds);
    } catch (error) {
      set({ playbackError: getUserFacingError(error) });
    }
  },
  setVolume: async (volume) => {
    if (!playerEngine) {
      return;
    }

    try {
      await playerEngine.setVolume(volume);
      set({ volume: Math.min(Math.max(volume, 0), 1) });
    } catch (error) {
      set({ playbackError: getUserFacingError(error) });
    }
  },
  clearSpotifyError: () => set({ spotifyError: null }),
  });
});
