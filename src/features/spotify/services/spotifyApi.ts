import { spotifyAuthService } from './spotifyAuthService';
import type {
  SpotifyAlbum,
  SpotifyAlbumTrack,
  SpotifyFollowingArtists,
  SpotifyPage,
  SpotifyProfile,
  SpotifyPlaylistItem,
  SpotifySavedAlbum,
  SpotifySavedTrack,
  SpotifySearchResults,
  SpotifyPlaylist,
} from '../types';

const API_ORIGIN = 'https://api.spotify.com';

function filterNullPageItems<T>(page: SpotifyPage<T | null>): SpotifyPage<T> {
  return {
    ...page,
    items: page.items.filter((item): item is T => item !== null),
  };
}

export class SpotifyApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = 'SpotifyApiError';
  }
}

function getApiUrl(path: string) {
  const url = new URL(path, API_ORIGIN);

  if (url.origin !== API_ORIGIN || !url.pathname.startsWith('/v1/')) {
    throw new Error('Spotify devolvió una dirección de API no válida.');
  }

  return url;
}

async function getErrorMessage(response: Response) {
  const responseText = await response.text();

  if (responseText) {
    try {
      const payload: unknown = JSON.parse(responseText);
      if (
        typeof payload === 'object'
        && payload !== null
        && 'error' in payload
        && typeof payload.error === 'object'
        && payload.error !== null
        && 'message' in payload.error
        && typeof payload.error.message === 'string'
      ) {
        return payload.error.message;
      }
    } catch {
      return `Spotify respondió con HTTP ${response.status}.`;
    }
  }

  return `Spotify respondió con HTTP ${response.status}.`;
}

async function authorizedFetch(
  path: string,
  init: RequestInit = {},
  hasRetried = false,
): Promise<Response> {
  const url = getApiUrl(path);
  const accessToken = await spotifyAuthService.getAccessToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${accessToken}`);
  const response = await fetch(url, {
    ...init,
    headers,
  });

  if (response.status === 401 && !hasRetried) {
    await spotifyAuthService.getAccessToken(true);
    return authorizedFetch(path, init, true);
  }

  if (!response.ok) {
    const message = await getErrorMessage(response);
    const retryAfter = response.headers.get('Retry-After');
    throw new SpotifyApiError(
      message,
      response.status,
      retryAfter ? Number(retryAfter) : null,
    );
  }

  return response;
}

export async function spotifyGet<T>(path: string): Promise<T> {
  const response = await authorizedFetch(path);
  return await response.json() as T;
}

export async function spotifyPut(path: string, body?: unknown) {
  const init: RequestInit = { method: 'PUT' };

  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }

  await authorizedFetch(path, init);
}

export async function spotifyPost<T>(path: string, body: unknown): Promise<T> {
  const response = await authorizedFetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return await response.json() as T;
}

export async function spotifyDelete(path: string) {
  await authorizedFetch(path, { method: 'DELETE' });
}

export function getPathFromNext(next: string) {
  const url = new URL(next);

  if (url.origin !== API_ORIGIN || !url.pathname.startsWith('/v1/')) {
    throw new Error('Spotify devolvió un enlace de paginación no válido.');
  }

  return `${url.pathname}${url.search}`;
}

export function getCurrentProfile() {
  return spotifyGet<SpotifyProfile>('/v1/me');
}

export async function getCurrentPlaylists(path = '/v1/me/playlists?limit=20&offset=0') {
  const page = await spotifyGet<SpotifyPage<SpotifyPlaylist | null>>(path);
  return filterNullPageItems(page);
}

export async function getPlaylistItems(playlistId: string, path?: string) {
  const endpoint = path
    ?? `/v1/playlists/${encodeURIComponent(playlistId)}/items?limit=50`;
  const page = await spotifyGet<SpotifyPage<SpotifyPlaylistItem | null>>(endpoint);
  return filterNullPageItems(page);
}

export async function getAlbumTracks(albumId: string, path?: string) {
  const endpoint = path
    ?? `/v1/albums/${encodeURIComponent(albumId)}/tracks?limit=50`;
  const page = await spotifyGet<SpotifyPage<SpotifyAlbumTrack | null>>(endpoint);
  return filterNullPageItems(page);
}

export async function getArtistAlbums(artistId: string, path?: string) {
  const endpoint = path
    ?? `/v1/artists/${encodeURIComponent(artistId)}/albums?include_groups=album%2Csingle&limit=10`;
  const page = await spotifyGet<SpotifyPage<SpotifyAlbum | null>>(endpoint);
  return filterNullPageItems(page);
}

export async function getSavedAlbums() {
  const page = await spotifyGet<SpotifyPage<SpotifySavedAlbum | null>>('/v1/me/albums?limit=20');
  const nonNullPage = filterNullPageItems(page);
  return {
    ...nonNullPage,
    items: nonNullPage.items.filter((item) => item.album !== null),
  };
}

export async function getSavedTracks(path = '/v1/me/tracks?limit=20') {
  const page = await spotifyGet<SpotifyPage<SpotifySavedTrack | null>>(path);
  return filterNullPageItems(page);
}

export async function getFollowedArtists() {
  const response = await spotifyGet<SpotifyFollowingArtists & {
    artists: SpotifyFollowingArtists['artists'] & { items: (SpotifyFollowingArtists['artists']['items'][number] | null)[] };
  }>('/v1/me/following?type=artist&limit=20');
  return {
    ...response,
    artists: filterNullPageItems(response.artists),
  };
}

export function checkLibraryItems(uris: string[]) {
  const parameters = new URLSearchParams({ uris: uris.join(',') });
  return spotifyGet<boolean[]>(`/v1/me/library/contains?${parameters.toString()}`);
}

export function saveLibraryItem(uri: string) {
  const parameters = new URLSearchParams({ uris: uri });
  return spotifyPut(`/v1/me/library?${parameters.toString()}`);
}

export function removeLibraryItem(uri: string) {
  const parameters = new URLSearchParams({ uris: uri });
  return spotifyDelete(`/v1/me/library?${parameters.toString()}`);
}

export function createSpotifyPlaylist(name: string) {
  return spotifyPost<SpotifyPlaylist>('/v1/me/playlists', { name, public: false });
}

export function addSpotifyPlaylistItems(playlistId: string, uris: string[]) {
  return spotifyPost<{ snapshot_id: string }>(
    `/v1/playlists/${encodeURIComponent(playlistId)}/items`,
    { uris },
  );
}

export async function searchSpotifyCatalog(query: string, path?: string) {
  const parameters = new URLSearchParams({
    q: query,
    type: 'track,album,artist,playlist',
    limit: '5',
  });
  const endpoint = path ?? `/v1/search?${parameters.toString()}`;
  type SearchPage<T> = SpotifyPage<T | null>;
  const results = await spotifyGet<{
    tracks?: SearchPage<SpotifySearchResults['tracks']['items'][number]>;
    albums?: SearchPage<SpotifySearchResults['albums']['items'][number]>;
    artists?: SearchPage<SpotifySearchResults['artists']['items'][number]>;
    playlists?: SearchPage<SpotifySearchResults['playlists']['items'][number]>;
  }>(endpoint);
  const emptyPage = <T,>(): SpotifyPage<T> => ({ items: [], next: null, total: 0 });

  return {
    tracks: results.tracks
      ? filterNullPageItems(results.tracks)
      : emptyPage<SpotifySearchResults['tracks']['items'][number]>(),
    albums: results.albums
      ? filterNullPageItems(results.albums)
      : emptyPage<SpotifySearchResults['albums']['items'][number]>(),
    artists: results.artists
      ? filterNullPageItems(results.artists)
      : emptyPage<SpotifySearchResults['artists']['items'][number]>(),
    playlists: results.playlists
      ? filterNullPageItems(results.playlists)
      : emptyPage<SpotifySearchResults['playlists']['items'][number]>(),
  };
}

export function startSpotifyPlayback(
  trackUris: string[],
  deviceId: string,
  positionMs = 0,
) {
  const parameters = new URLSearchParams({ device_id: deviceId });
  return spotifyPut(`/v1/me/player/play?${parameters.toString()}`, {
    uris: trackUris,
    position_ms: positionMs,
  });
}

export function startSpotifyContext(contextUri: string, deviceId: string, offsetUri?: string) {
  const parameters = new URLSearchParams({ device_id: deviceId });
  return spotifyPut(`/v1/me/player/play?${parameters.toString()}`, {
    context_uri: contextUri,
    ...(offsetUri ? { offset: { uri: offsetUri } } : {}),
  });
}
