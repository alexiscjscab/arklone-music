import { create } from 'zustand';
import {
  clearPlaybackSource,
  registerPlaybackSource,
  startPlaybackSource,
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

interface SpotifyState {
  isConfigured: boolean;
  isInitializing: boolean;
  isInitialized: boolean;
  isLoadingMorePlaylists: boolean;
  isLoadingMoreSavedTracks: boolean;
  isSearching: boolean;
  connectionStatus: SpotifyConnectionStatus;
  sdkStatus: SpotifySdkStatus;
  profile: SpotifyProfile | null;
  playlists: SpotifyPlaylist[];
  playlistsNext: string | null;
  savedTracks: SpotifyTrack[];
  savedTracksNext: string | null;
  savedAlbums: SpotifyAlbum[];
  followedArtists: SpotifyArtist[];
  favoriteStatuses: Record<string, boolean>;
  favoriteActionUris: string[];
  isCreatingPlaylist: boolean;
  searchResults: SpotifySearchResults | null;
  playbackState: SpotifyPlaybackState | null;
  volume: number;
  deviceId: string | null;
  spotifyError: string | null;
  playbackError: string | null;
  initialize: () => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => void;
  loadMorePlaylists: () => Promise<void>;
  loadMoreSavedTracks: () => Promise<void>;
  search: (query: string) => Promise<void>;
  refreshFavoriteStatuses: (uris: string[]) => Promise<void>;
  playTrack: (track: SpotifyTrack, queue?: SpotifyTrack[]) => Promise<void>;
  toggleFavorite: (uri: string, item: SpotifyLibraryItem) => Promise<void>;
  createPlaylist: (name: string) => Promise<SpotifyPlaylist | null>;
  addTracksToPlaylist: (playlistId: string, uris: string[]) => Promise<void>;
  playContext: (contextUri: string) => Promise<void>;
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
  const failures = [playlistResult, albumResult, trackResult, artistResult]
    .filter((result) => result.status === 'rejected');

  return {
    profile,
    playlists: playlistPage?.items ?? [],
    playlistsNext: playlistPage?.next ?? null,
    savedAlbums: albumPage?.items.map((item: SpotifySavedAlbum) => item.album) ?? [],
    savedTracks: trackPage?.items.flatMap((item: SpotifySavedTrack) => (
      item.track ? [item.track] : []
    )) ?? [],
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
        useSpotifyStore.setState({ playbackState });
      }
    },
    onError: (message) => {
      if (playerEngine === engine) {
        useSpotifyStore.setState({ sdkStatus: 'error', playbackError: message });
      }
    },
  });
}

export const useSpotifyStore = create<SpotifyState>((set, get) => ({
  isConfigured: spotifyAuthService.isConfigured,
  isInitializing: false,
  isInitialized: false,
  isLoadingMorePlaylists: false,
  isLoadingMoreSavedTracks: false,
  isSearching: false,
  connectionStatus: 'disconnected',
  sdkStatus: 'idle',
  profile: null,
  playlists: [],
  playlistsNext: null,
  savedTracks: [],
  savedTracksNext: null,
  savedAlbums: [],
  followedArtists: [],
  favoriteStatuses: {},
  favoriteActionUris: [],
  isCreatingPlaylist: false,
  searchResults: null,
  playbackState: null,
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
      isLoadingMoreSavedTracks: false,
      sdkStatus: 'idle',
      profile: null,
      playlists: [],
      playlistsNext: null,
      savedTracks: [],
      savedTracksNext: null,
      savedAlbums: [],
      followedArtists: [],
      favoriteStatuses: {},
      favoriteActionUris: [],
      isCreatingPlaylist: false,
      searchResults: null,
      playbackState: null,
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
      set({ searchResults: null, spotifyError: null, isSearching: false });
      return;
    }

    set({ isSearching: true, spotifyError: null });

    try {
      const searchResults = await searchSpotifyCatalog(normalizedQuery);
      if (requestId === searchRequestId) {
        set({ searchResults });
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
  playTrack: async (track, queue) => {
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

    set({ playbackError: null });

    try {
      const activation = engine.activateElement();
      const trackUris = [
        track.uri,
        ...(queue ?? [])
          .filter(({ uri, is_playable }) => uri !== track.uri && is_playable !== false)
          .map(({ uri }) => uri),
      ];
      await startPlaybackSource('spotify', async () => {
        await startSpotifyPlayback([...new Set(trackUris)].slice(0, 100), deviceId);
        await activation;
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
          return {
            favoriteStatuses,
            savedTracks: isSaved
              ? state.savedTracks.filter((track) => track.uri !== uri)
              : state.savedTracks.some((track) => track.uri === uri)
                ? state.savedTracks
                : [...state.savedTracks, item],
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
  playContext: async (contextUri) => {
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
    } catch (error) {
      set({ playbackError: getUserFacingError(error) });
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
      await playerEngine.nextTrack();
    } catch (error) {
      set({ playbackError: getUserFacingError(error) });
    }
  },
  playPrevious: async () => {
    if (!playerEngine) {
      return;
    }

    try {
      await playerEngine.previousTrack();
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
        set({ playbackState });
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
}));
