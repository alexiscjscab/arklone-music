import { useState } from 'react';
import { Heart } from 'lucide-react';
import styled from 'styled-components';
import { useSpotifyStore } from '../store/spotifyStore';
import type { SpotifyLibraryItem, SpotifyTrack } from '../types';

const FavoriteButton = styled.button`
  width: 34px;
  height: 34px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border: 0;
  border-radius: 9px;
  color: #b7a3ff;
  background: transparent;

  &:hover:not(:disabled),
  &:focus-visible {
    color: #e8ddff;
    background: rgba(139, 92, 246, 0.12);
  }

  &:disabled {
    cursor: wait;
    opacity: 0.5;
  }
`;

const TrackActions = styled.div`
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 5px;
`;

const PlaylistSelect = styled.select`
  width: 92px;
  max-width: 92px;
  height: 34px;
  padding: 0 7px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 9px;
  color: #c5c7d2;
  background: rgba(255, 255, 255, 0.025);
  font-size: 0.7rem;

  &:disabled {
    cursor: wait;
    opacity: 0.55;
  }
`;

export function SpotifyFavoriteButton({
  uri,
  item,
  label,
}: {
  uri: string;
  item: SpotifyLibraryItem;
  label: string;
}) {
  const isFavorite = useSpotifyStore((state) => state.favoriteStatuses[uri] ?? false);
  const isUpdating = useSpotifyStore((state) => state.favoriteActionUris.includes(uri));
  const toggleFavorite = useSpotifyStore((state) => state.toggleFavorite);
  const action = isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos';

  return (
    <FavoriteButton
      type="button"
      aria-label={`${action}: ${label}`}
      aria-pressed={isFavorite}
      title={`${action}: ${label}`}
      disabled={isUpdating}
      onClick={() => void toggleFavorite(uri, item)}
    >
      <Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} />
    </FavoriteButton>
  );
}

export function SpotifyTrackLibraryActions({ track }: { track: SpotifyTrack }) {
  const playlists = useSpotifyStore((state) => state.playlists);
  const editablePlaylists = playlists.filter((playlist) => playlist.public !== true);
  const addTracksToPlaylist = useSpotifyStore((state) => state.addTracksToPlaylist);
  const [selectedPlaylist, setSelectedPlaylist] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  function addToPlaylist(playlistId: string) {
    if (!playlistId || isAdding) {
      return;
    }

    setSelectedPlaylist('');
    setIsAdding(true);
    void addTracksToPlaylist(playlistId, [track.uri]).finally(() => setIsAdding(false));
  }

  return (
    <TrackActions>
      <SpotifyFavoriteButton uri={track.uri} item={track} label={track.name} />
      {editablePlaylists.length > 0 && (
        <PlaylistSelect
          aria-label={`Agregar ${track.name} a una playlist de Spotify`}
          value={selectedPlaylist}
          disabled={isAdding}
          onChange={(event) => addToPlaylist(event.currentTarget.value)}
        >
          <option value="">A playlist</option>
          {editablePlaylists.map((playlist) => (
            <option key={playlist.id} value={playlist.id}>{playlist.name}</option>
          ))}
        </PlaylistSelect>
      )}
    </TrackActions>
  );
}
