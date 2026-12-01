import { useState, type FormEvent } from 'react';
import { ArrowUpRight, ListMusic, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useLocalLibraryStore } from '../features/local-library/store/localLibraryStore';

const Page = styled.section`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const Heading = styled.div`
  h1 {
    margin: 0;
    font-size: clamp(1.8rem, 4vw, 2.65rem);
    letter-spacing: -0.045em;
  }

  p {
    margin: 8px 0 0;
    color: #9296a8;
    font-size: 0.9rem;
  }
`;

const CreateForm = styled.form`
  display: flex;
  gap: 10px;

  @media (max-width: 500px) {
    align-items: stretch;
    flex-direction: column;
  }
`;

const NameInput = styled.input`
  min-width: 0;
  height: 44px;
  flex: 1;
  padding: 0 13px;
  border: 1px solid rgba(177, 181, 216, 0.12);
  border-radius: 11px;
  outline: 0;
  color: #f1f1f6;
  background: rgba(18, 20, 32, 0.76);

  &:focus {
    border-color: rgba(139, 92, 246, 0.42);
  }

  &::placeholder {
    color: #777b8d;
  }
`;

const CreateButton = styled.button`
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 16px;
  border: 1px solid rgba(167, 142, 255, 0.36);
  border-radius: 11px;
  color: #f5f2ff;
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.85), rgba(103, 78, 196, 0.86));
  font-size: 0.86rem;
  font-weight: 700;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.45;
  }
`;

const Message = styled.p`
  margin: -12px 0 0;
  color: #ffb8a8;
  font-size: 0.84rem;
`;

const PlaylistGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 14px;
`;

const PlaylistCard = styled(Link)`
  min-height: 158px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 18px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 16px;
  color: inherit;
  text-decoration: none;
  background:
    radial-gradient(circle at 90% 5%, rgba(50, 200, 220, 0.1), transparent 9rem),
    rgba(18, 20, 32, 0.82);
  transition: border-color 150ms ease, transform 150ms ease;

  &:hover {
    transform: translateY(-2px);
    border-color: rgba(139, 92, 246, 0.3);
  }

  &:focus-visible {
    outline: 2px solid #a98aff;
    outline-offset: 3px;
  }
`;

const CardTop = styled.div`
  display: flex;
  justify-content: space-between;
  color: #a894ec;
`;

const PlaylistName = styled.h2`
  overflow: hidden;
  margin: 0 0 6px;
  color: #eceef6;
  font-size: 1rem;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const TrackCount = styled.p`
  margin: 0;
  color: #85899a;
  font-size: 0.8rem;
`;

const EmptyState = styled.div`
  min-height: 250px;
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
    max-width: 380px;
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.6;
  }
`;

const Notice = styled.p`
  margin: 0;
  color: #74788b;
  font-size: 0.78rem;
  line-height: 1.5;
`;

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
