import { useState, type FormEvent } from 'react';
import { ArrowUpRight, ListMusic, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLocalLibraryStore } from '../features/local-library/store/localLibraryStore';
import {
  Page,
  Heading,
  CreateForm,
  NameInput,
  CreateButton,
  Message,
  PlaylistGrid,
  PlaylistCard,
  CardTop,
  PlaylistName,
  TrackCount,
  EmptyState,
  Notice,
} from './PlaylistsPage.styles';

export function PlaylistsPage() {
  const navigate = useNavigate();
  const playlists = useLocalLibraryStore((state) => state.playlists);
  const isHydrating = useLocalLibraryStore((state) => state.isHydrating);
  const tracks = useLocalLibraryStore((state) => state.tracks);
  const playlistError = useLocalLibraryStore((state) => state.playlistError);
  const storageError = useLocalLibraryStore((state) => state.storageError);
  const createPlaylist = useLocalLibraryStore((state) => state.createPlaylist);
  const clearPlaylistError = useLocalLibraryStore((state) => state.clearPlaylistError);
  const [name, setName] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearPlaylistError();
    const playlistId = await createPlaylist(name);

    if (playlistId) {
      setName('');
      navigate(`/playlists/${playlistId}`);
    }
  }

  return (
    <Page>
      <Heading>
        <h1>Playlists</h1>
        <p>Crea listas personales con las canciones de tu biblioteca local.</p>
      </Heading>

      <CreateForm onSubmit={(event) => void handleSubmit(event)}>
        <NameInput
          aria-label="Nombre de la nueva playlist"
          placeholder="Nombre de la playlist"
          maxLength={60}
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <CreateButton type="submit" disabled={isHydrating || !name.trim()}>
          <Plus size={17} />
          Crear playlist
        </CreateButton>
      </CreateForm>

      {playlistError && <Message role="alert">{playlistError}</Message>}
      {storageError && <Message role="status">{storageError}</Message>}

      {isHydrating ? (
        <EmptyState>
          <div>
            <ListMusic size={28} aria-hidden="true" />
            <h2>Cargando playlists</h2>
            <p>Estamos restaurando tus listas guardadas en este dispositivo.</p>
          </div>
        </EmptyState>
      ) : playlists.length > 0 ? (
        <PlaylistGrid>
          {playlists.map((playlist) => (
            <PlaylistCard key={playlist.id} to={`/playlists/${playlist.id}`}>
              <CardTop>
                <ListMusic size={20} />
                <ArrowUpRight size={16} />
              </CardTop>
              <div>
                <PlaylistName title={playlist.name}>{playlist.name}</PlaylistName>
                <TrackCount>
                  {playlist.trackIds.length} {playlist.trackIds.length === 1 ? 'canción' : 'canciones'}
                </TrackCount>
              </div>
            </PlaylistCard>
          ))}
        </PlaylistGrid>
      ) : (
        <EmptyState>
          <div>
            <ListMusic size={28} aria-hidden="true" />
            <h2>Todavía no tienes playlists</h2>
            <p>Crea una lista y agrega tus canciones locales favoritas.</p>
          </div>
        </EmptyState>
      )}

      <Notice>
        Las playlists y sus canciones se guardan en este dispositivo. {tracks.length} canciones locales disponibles.
      </Notice>
    </Page>
  );
}
