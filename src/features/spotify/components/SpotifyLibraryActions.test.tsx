import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlaybackSourceStore } from '../../../core/player/playbackSourceStore';
import { useSpotifyStore } from '../store/spotifyStore';
import type { SpotifyLibraryItem, SpotifyPlaylist, SpotifyTrack } from '../types';
import { SpotifyFavoriteButton, SpotifyTrackLibraryActions } from './SpotifyLibraryActions';

const track: SpotifyTrack = {
  id: 'track-id',
  name: 'Canción favorita',
  uri: 'spotify:track:track-id',
  duration_ms: 1000,
  artists: [{ id: 'artist-id', name: 'Artista', uri: 'spotify:artist:artist-id' }],
  album: {
    id: 'album-id',
    name: 'Álbum',
    uri: 'spotify:album:album-id',
    images: [],
    artists: [{ id: 'artist-id', name: 'Artista', uri: 'spotify:artist:artist-id' }],
  },
};

const playlist: SpotifyPlaylist = {
  id: 'playlist-id',
  name: 'Mi playlist',
  uri: 'spotify:playlist:playlist-id',
  description: null,
  images: [],
  external_urls: { spotify: 'https://open.spotify.com/playlist/playlist-id' },
  public: false,
};

const toggleFavorite = vi.fn(async (_uri: string, _item: SpotifyLibraryItem) => {});
const addTracksToPlaylist = vi.fn(async (_playlistId: string, _uris: string[]) => {});
const addTrackToPlaybackQueue = vi.fn((_track: SpotifyTrack) => {});
const initialToggleFavorite = useSpotifyStore.getState().toggleFavorite;
const initialAddTracksToPlaylist = useSpotifyStore.getState().addTracksToPlaylist;
const initialAddTrackToPlaybackQueue = useSpotifyStore.getState().addTrackToPlaybackQueue;

beforeEach(() => {
  toggleFavorite.mockClear();
  addTracksToPlaylist.mockClear();
  useSpotifyStore.setState({
    favoriteStatuses: { [track.uri]: true },
    favoriteActionUris: [],
    toggleFavorite,
    playlists: [playlist],
    addTracksToPlaylist,
    addTrackToPlaybackQueue,
    playbackQueue: [{
      ...track,
      id: 'current-id',
      name: 'Canción actual',
      uri: 'spotify:track:current-id',
    }],
    playbackState: {
      paused: false,
      position: 0,
      duration: 1000,
      track_window: {
        current_track: {
          id: 'current-id',
          name: 'Canción actual',
          uri: 'spotify:track:current-id',
          artists: [{ name: 'Artista' }],
          album: { images: [] },
        },
      },
    },
  });
  usePlaybackSourceStore.setState({ activeSource: 'spotify' });
});

afterEach(() => {
  cleanup();
  useSpotifyStore.setState({
    favoriteStatuses: {},
    favoriteActionUris: [],
    toggleFavorite: initialToggleFavorite,
    playlists: [],
    addTracksToPlaylist: initialAddTracksToPlaylist,
    addTrackToPlaybackQueue: initialAddTrackToPlaybackQueue,
    playbackQueue: [],
    playbackState: null,
  });
  usePlaybackSourceStore.setState({ activeSource: null });
});

describe('Spotify library actions', () => {
  it('marks saved songs as favorites and allows removing them', () => {
    render(<SpotifyFavoriteButton uri={track.uri} item={track} label={track.name} />);

    const button = screen.getByRole('button', { name: 'Quitar de favoritos: Canción favorita' });
    expect(button.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(button);
    expect(toggleFavorite).toHaveBeenCalledWith(track.uri, track);
  });

  it('adds a song to the selected private Spotify playlist', async () => {
    render(<SpotifyTrackLibraryActions track={track} />);

    fireEvent.change(
      screen.getByRole('combobox', { name: 'Agregar Canción favorita a una playlist de Spotify' }),
      { target: { value: playlist.id } },
    );

    await waitFor(() => {
      expect(addTracksToPlaylist).toHaveBeenCalledWith(playlist.id, [track.uri]);
    });
  });

  it('adds a song to the active playback queue', () => {
    render(<SpotifyTrackLibraryActions track={track} />);

    fireEvent.click(screen.getByRole('button', { name: 'Agregar a la cola: Canción favorita' }));

    expect(addTrackToPlaybackQueue).toHaveBeenCalledWith(track);
  });

  it('disables adding a song that is already queued', () => {
    useSpotifyStore.setState({ playbackQueue: [track] });
    render(<SpotifyTrackLibraryActions track={track} />);

    expect(screen.getByRole('button', { name: 'Ya está en la cola: Canción favorita' }).hasAttribute('disabled')).toBe(true);
  });
});
