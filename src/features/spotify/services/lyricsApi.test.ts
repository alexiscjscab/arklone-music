import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLyrics, LyricsApiError } from './lyricsApi';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getLyrics', () => {
  it('requests a track using its identifying metadata and duration', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      trackName: 'Track',
      artistName: 'Artist',
      albumName: 'Album',
      duration: 180,
      instrumental: false,
      plainLyrics: 'Lyrics',
      syncedLyrics: null,
    })));
    vi.stubGlobal('fetch', fetchMock);

    await getLyrics({
      trackName: 'Track',
      artistName: 'Artist',
      albumName: 'Album',
      durationSeconds: 180.4,
    });

    const [url, options] = fetchMock.mock.calls[0];
    expect(String(url)).toContain('track_name=Track');
    expect(String(url)).toContain('artist_name=Artist');
    expect(String(url)).toContain('album_name=Album');
    expect(String(url)).toContain('duration=180');
    expect(options?.headers).toEqual({
      'Lrclib-Client': 'Arklone-Music/1.0 (https://github.com/alexiscjscab/arklone-music)',
    });
  });

  it('treats a missing record as an empty result', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })));

    await expect(getLyrics({ trackName: 'Unknown', artistName: 'Unknown' })).resolves.toBeNull();
  });

  it('surfaces rate limits and their retry delay', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, {
      status: 429,
      headers: { 'Retry-After': '30' },
    })));

    await expect(getLyrics({ trackName: 'Track', artistName: 'Artist' }))
      .rejects.toMatchObject({
        name: 'LyricsApiError',
        status: 429,
        retryAfterSeconds: 30,
      } satisfies Partial<LyricsApiError>);
  });
});
