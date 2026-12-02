import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./spotifyAuthService', () => ({
  spotifyAuthService: {
    getAccessToken: vi.fn(async () => 'access-token'),
  },
}));

import {
  addSpotifyPlaylistItems,
  checkLibraryItems,
  createSpotifyPlaylist,
  removeLibraryItem,
  saveLibraryItem,
  searchSpotifyCatalog,
  startSpotifyContext,
  startSpotifyPlayback,
} from './spotifyApi';

const createdPlaylist = {
  id: 'playlist-id',
  name: 'Favoritas',
  uri: 'spotify:playlist:playlist-id',
  description: null,
  images: [],
  external_urls: { spotify: 'https://open.spotify.com/playlist/playlist-id' },
  public: false,
  tracks: { total: 0 },
};

const fetchMock = vi.fn<typeof fetch>(async (input, _init) => {
  const path = new URL(String(input)).pathname;

  if (path === '/v1/me/library/contains') {
    return new Response(JSON.stringify([true, false]), { status: 200 });
  }
  if (path === '/v1/me/playlists') {
    return new Response(JSON.stringify(createdPlaylist), { status: 201 });
  }
  if (path === '/v1/playlists/playlist-id/items') {
    return new Response(JSON.stringify({ snapshot_id: 'snapshot-id' }), { status: 201 });
  }

  return new Response(null, { status: 204 });
});

beforeEach(() => {
  fetchMock.mockClear();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Spotify library and playlist API', () => {
  it('checks, saves, and removes library items using Spotify URIs', async () => {
    const uris = ['spotify:track:one', 'spotify:album:two'];

    await expect(checkLibraryItems(uris)).resolves.toEqual([true, false]);
    await saveLibraryItem(uris[0]);
    await removeLibraryItem(uris[0]);

    const calls = fetchMock.mock.calls;
    expect(new URL(String(calls[0][0])).searchParams.get('uris')).toBe(uris.join(','));
    expect(calls[1][1]?.method).toBe('PUT');
    expect(new URL(String(calls[1][0])).searchParams.get('uris')).toBe(uris[0]);
    expect(calls[2][1]?.method).toBe('DELETE');
  });

  it('creates a private playlist and adds songs to it', async () => {
    await expect(createSpotifyPlaylist('Favoritas')).resolves.toMatchObject(createdPlaylist);
    await addSpotifyPlaylistItems('playlist-id', ['spotify:track:first', 'spotify:track:second']);

    const createBody = JSON.parse(String(fetchMock.mock.calls[0][1]?.body)) as {
      name: string;
      public: boolean;
    };
    const addBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body)) as { uris: string[] };

    expect(createBody).toEqual({ name: 'Favoritas', public: false });
    expect(addBody.uris).toEqual(['spotify:track:first', 'spotify:track:second']);
  });

  it('starts playback with an ordered list of track URIs', async () => {
    await startSpotifyPlayback(['spotify:track:first', 'spotify:track:next'], 'device-id');

    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      uris: ['spotify:track:first', 'spotify:track:next'],
      position_ms: 0,
    });
  });

  it('starts a Spotify context from the selected track', async () => {
    await startSpotifyContext(
      'spotify:playlist:playlist-id',
      'device-id',
      'spotify:track:selected',
    );

    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      context_uri: 'spotify:playlist:playlist-id',
      offset: { uri: 'spotify:track:selected' },
    });
  });

  it('filters null items returned in Spotify search categories', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({
      tracks: { items: [null], next: null, total: 1 },
      albums: { items: [null], next: null, total: 1 },
      artists: { items: [null], next: null, total: 1 },
      playlists: {
        items: [null, createdPlaylist],
        next: null,
        total: 2,
      },
    }), { status: 200 }));

    const results = await searchSpotifyCatalog('test');

    expect(results.tracks.items).toEqual([]);
    expect(results.albums.items).toEqual([]);
    expect(results.artists.items).toEqual([]);
    expect(results.playlists.items).toEqual([createdPlaylist]);
    expect(results.playlists.total).toBe(2);
    const searchUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(searchUrl.searchParams.get('q')).toBe('test');
    expect(searchUrl.searchParams.get('limit')).toBe('5');
  });

  it('accepts Spotify track-only pagination responses', async () => {
    const track = {
      id: 'track-id',
      uri: 'spotify:track:track-id',
      name: 'Canción paginada',
      duration_ms: 180_000,
      artists: [],
      album: { id: 'album-id', name: 'Álbum', uri: 'spotify:album:album-id', images: [], artists: [] },
    };
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({
      tracks: { items: [track], next: null, total: 381, offset: 10, limit: 5 },
    }), { status: 200 }));

    const results = await searchSpotifyCatalog(
      '',
      '/v1/search?offset=10&limit=5&query=flemita&type=track',
    );

    expect(results.tracks.items).toEqual([track]);
    expect(results.tracks.total).toBe(381);
    expect(results.albums.items).toEqual([]);
    expect(results.artists.items).toEqual([]);
    expect(results.playlists.items).toEqual([]);
  });
});
