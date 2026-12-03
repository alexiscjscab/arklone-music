import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, ListMusic, Music2, Pause, Play, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLocalLibraryStore } from '../features/local-library/store/localLibraryStore';
import { useLocalPlayerStore } from '../features/local-library/store/localPlayerStore';
import {
  Page,
  BackLink,
  Heading,
  DeleteButton,
  AddForm,
  TrackSelect,
  AddButton,
  Message,
  TrackList,
  TrackRow,
  TrackMain,
  Artwork,
  TrackText,
  IconButton,
  EmptyState,
} from './PlaylistDetailPage.styles';

export function PlaylistDetailPage() {
  const { playlistId } = useParams();
  const navigate = useNavigate();
  const tracks = useLocalLibraryStore((state) => state.tracks);
  const playlists = useLocalLibraryStore((state) => state.playlists);
  const isHydrating = useLocalLibraryStore((state) => state.isHydrating);
  const playlistError = useLocalLibraryStore((state) => state.playlistError);
  const storageError = useLocalLibraryStore((state) => state.storageError);
  const addTrackToPlaylist = useLocalLibraryStore((state) => state.addTrackToPlaylist);
  const removeTrackFromPlaylist = useLocalLibraryStore((state) => state.removeTrackFromPlaylist);
  const deletePlaylist = useLocalLibraryStore((state) => state.deletePlaylist);
  const clearPlaylistError = useLocalLibraryStore((state) => state.clearPlaylistError);
  const currentTrackId = useLocalPlayerStore((state) => state.currentTrackId);
  const isPlaying = useLocalPlayerStore((state) => state.isPlaying);
  const playTrack = useLocalPlayerStore((state) => state.playTrack);
  const togglePlay = useLocalPlayerStore((state) => state.togglePlay);
  const [selectedTrackId, setSelectedTrackId] = useState('');

  const playlist = playlists.find((item) => item.id === playlistId);
  const playlistTracks = useMemo(
    () => playlist?.trackIds
      .map((trackId) => tracks.find((track) => track.id === trackId))
      .filter((track) => track !== undefined) ?? [],
    [playlist, tracks],
  );
  const availableTracks = tracks.filter((track) => !playlist?.trackIds.includes(track.id));

  async function handleAddTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!playlist || !selectedTrackId) {
      return;
    }

    clearPlaylistError();
    const trackId = selectedTrackId;
    await addTrackToPlaylist(playlist.id, trackId);
    const updatedPlaylist = useLocalLibraryStore.getState().playlists
      .find((item) => item.id === playlist.id);

    if (updatedPlaylist?.trackIds.includes(trackId)) {
      setSelectedTrackId('');
    }
  }

  async function handleDeletePlaylist() {
    if (!playlist) {
      return;
    }

    await deletePlaylist(playlist.id);
    if (!useLocalLibraryStore.getState().playlists.some(({ id }) => id === playlist.id)) {
      navigate('/playlists');
    }
  }

  function handlePlayback(trackId: string) {
    if (currentTrackId === trackId) {
      void togglePlay();
    } else {
      void playTrack(trackId);
    }
  }

  if (isHydrating) {
    return (
      <Page>
        <EmptyState>
          <div><ListMusic size={28} /><h2>Cargando playlist</h2><p>Un momento, por favor.</p></div>
        </EmptyState>
      </Page>
    );
  }

  if (!playlist) {
    return (
      <Page>
        <BackLink to="/playlists"><ArrowLeft size={16} />Volver a playlists</BackLink>
        <EmptyState>
          <div><ListMusic size={28} /><h2>Playlist no encontrada</h2><p>Puede que haya sido eliminada.</p></div>
        </EmptyState>
      </Page>
    );
  }

  return (
    <Page>
      <BackLink to="/playlists"><ArrowLeft size={16} />Todas las playlists</BackLink>

      <Heading>
        <div>
          <h1>{playlist.name}</h1>
          <p>{playlistTracks.length} {playlistTracks.length === 1 ? 'canción' : 'canciones'}</p>
        </div>
        <DeleteButton type="button" onClick={() => void handleDeletePlaylist()}>
          <Trash2 size={16} />
          Eliminar
        </DeleteButton>
      </Heading>

      <AddForm onSubmit={(event) => void handleAddTrack(event)}>
        <TrackSelect
          aria-label="Canción para agregar"
          value={selectedTrackId}
          onChange={(event) => setSelectedTrackId(event.currentTarget.value)}
          disabled={availableTracks.length === 0}
        >
          <option value="">
            {availableTracks.length === 0 ? 'No hay más canciones disponibles' : 'Selecciona una canción'}
          </option>
          {availableTracks.map((track) => (
            <option key={track.id} value={track.id}>{track.title} — {track.artist}</option>
          ))}
        </TrackSelect>
        <AddButton type="submit" disabled={!selectedTrackId}>
          Agregar canción
        </AddButton>
      </AddForm>

      {playlistError && <Message role="alert">{playlistError}</Message>}
      {storageError && <Message role="status">{storageError}</Message>}

      {playlistTracks.length > 0 ? (
        <TrackList aria-label={`Canciones de ${playlist.name}`}>
          {playlistTracks.map((track) => (
            <TrackRow key={track.id} $active={currentTrackId === track.id}>
              <TrackMain>
                <Artwork>
                  {track.artwork
                    ? <img src={track.artwork} alt={`Portada de ${track.album || track.title}`} />
                    : <Music2 size={19} aria-hidden="true" />}
                </Artwork>
                <TrackText>
                  <p>{track.title}</p>
                  <p>{track.artist}{track.album ? ` · ${track.album}` : ''}</p>
                </TrackText>
              </TrackMain>
              <IconButton
                type="button"
                aria-label={currentTrackId === track.id && isPlaying
                  ? `Pausar ${track.title}`
                  : `Reproducir ${track.title}`}
                onClick={() => handlePlayback(track.id)}
              >
                {currentTrackId === track.id && isPlaying
                  ? <Pause size={16} fill="currentColor" />
                  : <Play size={16} fill="currentColor" />}
              </IconButton>
              <IconButton
                type="button"
                aria-label={`Quitar ${track.title} de la playlist`}
                onClick={() => void removeTrackFromPlaylist(playlist.id, track.id)}
              >
                <Trash2 size={16} />
              </IconButton>
            </TrackRow>
          ))}
        </TrackList>
      ) : (
        <EmptyState>
          <div>
            <ListMusic size={28} />
            <h2>Esta playlist está vacía</h2>
            <p>Elige una canción de tu biblioteca para agregarla.</p>
          </div>
        </EmptyState>
      )}
    </Page>
  );
}
