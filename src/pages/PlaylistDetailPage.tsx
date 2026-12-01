import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, ListMusic, Music2, Pause, Play, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import styled from 'styled-components';
import { useLocalLibraryStore } from '../features/local-library/store/localLibraryStore';
import { useLocalPlayerStore } from '../features/local-library/store/localPlayerStore';

const Page = styled.section`
  display: flex;
  flex-direction: column;
  gap: 22px;
`;

const BackLink = styled(Link)`
  width: fit-content;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #9c9fb0;
  text-decoration: none;
  font-size: 0.84rem;

  &:hover {
    color: #e8e5f5;
  }
`;

const Heading = styled.header`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;

  h1 {
    margin: 0;
    overflow-wrap: anywhere;
    font-size: clamp(1.8rem, 4vw, 2.65rem);
    letter-spacing: -0.045em;
  }

  p {
    margin: 8px 0 0;
    color: #9296a8;
    font-size: 0.87rem;
  }
`;

const DeleteButton = styled.button`
  height: 40px;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  border: 1px solid rgba(255, 125, 145, 0.17);
  border-radius: 10px;
  color: #ff9aa8;
  background: rgba(255, 90, 110, 0.06);
  font-size: 0.82rem;

  &:hover {
    background: rgba(255, 90, 110, 0.12);
  }
`;

const AddForm = styled.form`
  display: flex;
  gap: 10px;

  @media (max-width: 550px) {
    flex-direction: column;
  }
`;

const TrackSelect = styled.select`
  height: 42px;
  min-width: 0;
  flex: 1;
  padding: 0 12px;
  border: 1px solid rgba(177, 181, 216, 0.12);
  border-radius: 11px;
  color: #d7d8e2;
  background: #141624;
  font-size: 0.84rem;
`;

const AddButton = styled.button`
  height: 42px;
  padding: 0 15px;
  border: 1px solid rgba(167, 142, 255, 0.3);
  border-radius: 11px;
  color: #f5f2ff;
  background: rgba(117, 88, 207, 0.7);
  font-size: 0.84rem;
  font-weight: 650;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }
`;

const Message = styled.p`
  margin: -10px 0 0;
  color: #ffb8a8;
  font-size: 0.84rem;
`;

const TrackList = styled.div`
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(177, 181, 216, 0.09);
  border-radius: 16px;
  overflow: hidden;
  background: rgba(16, 18, 29, 0.64);
`;

const TrackRow = styled.article<{ $active: boolean }>`
  min-height: 70px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 40px 40px;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: ${({ $active }) => ($active ? 'rgba(139, 92, 246, 0.06)' : 'transparent')};

  & + & {
    border-top: 1px solid rgba(177, 181, 216, 0.07);
  }
`;

const TrackMain = styled.div`
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 11px;
`;

const Artwork = styled.div`
  width: 44px;
  height: 44px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border: 1px solid rgba(177, 181, 216, 0.12);
  border-radius: 9px;
  color: #d7ceff;
  background: linear-gradient(145deg, rgba(139, 92, 246, 0.5), #171827 72%);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const TrackText = styled.div`
  min-width: 0;

  p {
    overflow: hidden;
    margin: 0;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  p:first-child {
    margin-bottom: 4px;
    color: #eaebf3;
    font-size: 0.86rem;
    font-weight: 650;
  }

  p:last-child {
    color: #85899b;
    font-size: 0.77rem;
  }
`;

const IconButton = styled.button`
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 9px;
  color: #9296a8;
  background: transparent;

  &:hover,
  &:focus-visible {
    color: #ffffff;
    background: rgba(139, 92, 246, 0.12);
  }
`;

const EmptyState = styled.div`
  min-height: 230px;
  display: grid;
  place-items: center;
  padding: 24px;
  border: 1px dashed rgba(177, 181, 216, 0.13);
  border-radius: 18px;
  color: #85899b;
  background: rgba(18, 20, 32, 0.35);
  text-align: center;

  svg {
    margin-bottom: 12px;
    color: #a28ce8;
  }

  h2 {
    margin: 0 0 6px;
    color: #e5e6ef;
    font-size: 1.05rem;
  }

  p {
    margin: 0;
    font-size: 0.85rem;
  }
`;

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
