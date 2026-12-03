import { describe, expect, it } from 'vitest';
import type { LocalTrack } from '../features/local-library/types';
import type { SpotifyTrack } from '../features/spotify/types';
import { sortLocalTracks, sortSpotifyTracks } from './libraryTrackSorting';

function makeLocalTrack(id: string, title: string, artist: string, addedAt: number): LocalTrack {
  return {
    id,
    file: new File([], `${title}.mp3`),
    objectUrl: '',
    title,
    artist,
    album: null,
    duration: 100,
    artwork: null,
    metadataStatus: 'available',
    addedAt,
  };
}

function makeSpotifyTrack(id: string, name: string, artist: string): SpotifyTrack {
  return {
    id,
    name,
    uri: `spotify:track:${id}`,
    duration_ms: 1000,
    artists: [{ id: `${id}-artist`, name: artist, uri: `spotify:artist:${id}-artist` }],
    album: {
      id: `${id}-album`,
      name: `${name} album`,
      uri: `spotify:album:${id}-album`,
      images: [],
      artists: [],
    },
  };
}

describe('library track sorting', () => {
  it('sorts local tracks by title, artist, and newest added date', () => {
    const tracks = [
      makeLocalTrack('old', 'Zeta', 'Beta', 100),
      makeLocalTrack('recent', 'Beta', 'Alpha', 300),
      makeLocalTrack('middle', 'Alpha', 'Gamma', 200),
    ];

    expect(sortLocalTracks(tracks, 'title').map(({ id }) => id))
      .toEqual(['middle', 'recent', 'old']);
    expect(sortLocalTracks(tracks, 'artist').map(({ id }) => id))
      .toEqual(['recent', 'old', 'middle']);
    expect(sortLocalTracks(tracks, 'addedAt').map(({ id }) => id))
      .toEqual(['recent', 'middle', 'old']);
  });

  it('sorts saved tracks by title, artist, and Spotify added date', () => {
    const tracks = [
      makeSpotifyTrack('old', 'Zeta', 'Beta'),
      makeSpotifyTrack('recent', 'Beta', 'Alpha'),
      makeSpotifyTrack('middle', 'Alpha', 'Gamma'),
    ];
    const addedAtByUri = {
      'spotify:track:old': '2025-01-01T00:00:00Z',
      'spotify:track:recent': '2026-03-01T00:00:00Z',
      'spotify:track:middle': '2025-06-01T00:00:00Z',
    };

    expect(sortSpotifyTracks(tracks, addedAtByUri, 'title').map(({ id }) => id))
      .toEqual(['middle', 'recent', 'old']);
    expect(sortSpotifyTracks(tracks, addedAtByUri, 'artist').map(({ id }) => id))
      .toEqual(['recent', 'old', 'middle']);
    expect(sortSpotifyTracks(tracks, addedAtByUri, 'addedAt').map(({ id }) => id))
      .toEqual(['recent', 'middle', 'old']);
  });
});
