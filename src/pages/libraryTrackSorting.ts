import type { LocalTrack } from '../features/local-library/types';
import type { SpotifyTrack } from '../features/spotify/types';

export type LibraryTrackSort = 'title' | 'artist' | 'addedAt';

function compareText(left: string, right: string) {
  return left.localeCompare(right, 'es', { sensitivity: 'base' });
}

function compareDateDescending(left: number, right: number) {
  return right - left;
}

export function sortLocalTracks(tracks: LocalTrack[], sortBy: LibraryTrackSort) {
  return [...tracks].sort((left, right) => {
    if (sortBy === 'artist') {
      return compareText(left.artist, right.artist) || compareText(left.title, right.title);
    }

    if (sortBy === 'addedAt') {
      return compareDateDescending(left.addedAt, right.addedAt)
        || compareText(left.title, right.title);
    }

    return compareText(left.title, right.title);
  });
}

export function sortSpotifyTracks(
  tracks: SpotifyTrack[],
  addedAtByUri: Record<string, string>,
  sortBy: LibraryTrackSort,
) {
  return [...tracks].sort((left, right) => {
    if (sortBy === 'artist') {
      const leftArtist = left.artists.map(({ name }) => name).join(', ');
      const rightArtist = right.artists.map(({ name }) => name).join(', ');
      return compareText(leftArtist, rightArtist) || compareText(left.name, right.name);
    }

    if (sortBy === 'addedAt') {
      const leftDate = Date.parse(addedAtByUri[left.uri] ?? '') || 0;
      const rightDate = Date.parse(addedAtByUri[right.uri] ?? '') || 0;
      return compareDateDescending(leftDate, rightDate) || compareText(left.name, right.name);
    }

    return compareText(left.name, right.name);
  });
}
