import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSpotifyStore } from '../store/spotifyStore';
import type { SpotifyAlbum, SpotifyAlbumTrack } from '../types';
import { getAlbumTracks } from '../services/spotifyApi';
import { SpotifyBrowsePanel } from './SpotifyBrowsePanel';

vi.mock('../services/spotifyApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/spotifyApi')>();
  return {
    ...actual,
    getAlbumTracks: vi.fn(),
  };
});

const album: SpotifyAlbum = {
  id: 'album-id',
  name: 'Álbum de prueba',
  uri: 'spotify:album:album-id',
  images: [],
  artists: [{ id: 'artist-id', name: 'Artista', uri: 'spotify:artist:artist-id' }],
};

function makeTrack(id: string, name: string): SpotifyAlbumTrack {
  return {
    id,
    name,
    uri: `spotify:track:${id}`,
    duration_ms: 120_000,
    artists: [{ id: 'artist-id', name: 'Artista', uri: 'spotify:artist:artist-id' }],
  };
}

describe('SpotifyBrowsePanel queue playback', () => {
  beforeEach(() => {
    useSpotifyStore.setState({
      refreshFavoriteStatuses: vi.fn(async () => {}),
      playlists: [],
    });
  });

  it('loads all album pages and sends the selected track with the full ordered queue', async () => {
    const firstTrack = makeTrack('first', 'Primera');
    const selectedTrack = makeTrack('selected', 'Elegida');
    const finalTrack = makeTrack('final', 'Última');
    const onPlayTrack = vi.fn();

    vi.mocked(getAlbumTracks)
      .mockResolvedValueOnce({
        items: [firstTrack, selectedTrack],
        next: 'https://api.spotify.com/v1/albums/album-id/tracks?offset=2',
        total: 3,
      })
      .mockResolvedValueOnce({
        items: [finalTrack],
        next: null,
        total: 3,
      });

    render(
      <SpotifyBrowsePanel
        target={{ kind: 'album', item: album }}
        canPlay
        onClose={vi.fn()}
        onPlayTrack={onPlayTrack}
        onPlayContext={vi.fn()}
        onSelectAlbum={vi.fn()}
      />,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Reproducir Elegida en Spotify' }));

    await waitFor(() => {
      expect(onPlayTrack).toHaveBeenCalledWith(
        { ...selectedTrack, album },
        [
          { ...firstTrack, album },
          { ...selectedTrack, album },
          { ...finalTrack, album },
        ],
        1,
        album.uri,
      );
    });
  });
});
