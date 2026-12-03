import { useEffect, useState, type FormEvent } from 'react';
import {
  Album as AlbumIcon,
  ChevronDown,
  Disc3,
  ExternalLink as ExternalLinkIcon,
  LoaderCircle,
  LogOut,
  Play,
  Plus,
  Search,
  UserRound,
  Wifi,
} from 'lucide-react';
import styled from 'styled-components';
import { usePlaybackSourceStore } from '../core/player/playbackSourceStore';
import {
  SpotifyBrowsePanel,
  type SpotifyBrowseTarget,
} from '../features/spotify/components/SpotifyBrowsePanel';
import {
  SpotifyFavoriteButton,
  SpotifyTrackLibraryActions,
} from '../features/spotify/components/SpotifyLibraryActions';
import { useSpotifyStore } from '../features/spotify/store/spotifyStore';
import type { SpotifyAlbum, SpotifyArtist, SpotifyPlaylist } from '../features/spotify/types';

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

const Notice = styled.p`
  margin: 0;
  padding: 12px 14px;
  border: 1px solid rgba(139, 92, 246, 0.16);
  border-radius: 12px;
  color: #b7b2cf;
  background: rgba(139, 92, 246, 0.055);
  font-size: 0.82rem;
  line-height: 1.55;
`;

const ErrorMessage = styled.p`
  margin: 0;
  padding: 12px 14px;
  border: 1px solid rgba(255, 125, 145, 0.18);
  border-radius: 12px;
  color: #ffb8a8;
  background: rgba(255, 90, 110, 0.055);
  font-size: 0.84rem;
  line-height: 1.5;
`;

const ConnectCard = styled.div`
  min-height: 240px;
  display: grid;
  place-items: center;
  padding: 28px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 20px;
  background:
    radial-gradient(circle at 50% 0%, rgba(139, 92, 246, 0.16), transparent 16rem),
    rgba(18, 20, 32, 0.8);
  text-align: center;

  h2 {
    margin: 14px 0 8px;
    color: #f0eff7;
    font-size: 1.2rem;
  }

  p {
    max-width: 470px;
    margin: 0 auto;
    color: #9296a8;
    font-size: 0.86rem;
    line-height: 1.6;
  }
`;

const ConnectButton = styled.button`
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  margin-top: 20px;
  padding: 0 17px;
  border: 1px solid rgba(148, 116, 255, 0.4);
  border-radius: 11px;
  color: #fff;
  background: linear-gradient(135deg, #7250c8, #49358e);
  font-size: 0.87rem;
  font-weight: 700;

  &:disabled {
    cursor: wait;
    opacity: 0.6;
  }
`;

const ConnectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 17px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 15px;
  background: rgba(18, 20, 32, 0.82);

  @media (max-width: 500px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

const ConnectionActions = styled.div`
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  gap: 8px;
`;

const Profile = styled.div`
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Avatar = styled.div`
  width: 44px;
  height: 44px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border: 1px solid rgba(139, 92, 246, 0.2);
  border-radius: 50%;
  color: #c3b4ff;
  background: rgba(139, 92, 246, 0.12);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const ProfileText = styled.div`
  min-width: 0;

  p {
    overflow: hidden;
    margin: 0;
    color: #f0eff7;
    font-size: 0.92rem;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    display: block;
    margin-top: 4px;
    color: #85899b;
    font-size: 0.77rem;
  }
`;

const DisconnectButton = styled.button`
  min-height: 38px;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 7px;
  padding: 0 11px;
  border: 1px solid rgba(177, 181, 216, 0.12);
  border-radius: 10px;
  color: #a7a9b8;
  background: transparent;
  font-size: 0.8rem;

  &:hover {
    color: #ffffff;
    border-color: rgba(255, 125, 145, 0.25);
  }
`;

const UpdatePermissionsButton = styled(DisconnectButton)`
  color: #c9b9ff;
  border-color: rgba(167, 142, 255, 0.24);
`;

const PlayerCard = styled.section`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  border: 1px solid rgba(50, 200, 220, 0.13);
  border-radius: 14px;
  background: rgba(17, 26, 34, 0.45);

  @media (max-width: 600px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

const PlayerInfo = styled.div`
  min-width: 0;

  strong {
    display: block;
    margin-bottom: 4px;
    color: #dceef0;
    font-size: 0.85rem;
  }

  span {
    display: block;
    overflow: hidden;
    color: #8999a0;
    font-size: 0.78rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const PlayerDetails = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 9px;

  span {
    display: inline-flex;
    overflow: visible;
    white-space: normal;
  }
`;

const PlayerDetail = styled.span`
  padding: 4px 8px;
  border: 1px solid rgba(50, 200, 220, 0.14);
  border-radius: 999px;
  color: #a7c4c8;
  background: rgba(50, 200, 220, 0.06);
  font-size: 0.67rem;
`;

const DetailTitleButton = styled.button`
  display: block;
  max-width: 100%;
  overflow: hidden;
  padding: 0;
  border: 0;
  color: #e5e6ef;
  background: transparent;
  font-size: 0.83rem;
  font-weight: 650;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    color: #c9b9ff;
  }
`;

const SearchForm = styled.form`
  display: flex;
  gap: 10px;
`;

const PlaylistCreateForm = styled.form`
  display: flex;
  gap: 10px;
  padding: 12px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 12px;
  background: rgba(18, 20, 32, 0.64);

  @media (max-width: 520px) {
    flex-wrap: wrap;
  }
`;

const PlaylistNameInput = styled.input`
  min-width: 0;
  min-height: 40px;
  flex: 1;
  padding: 0 11px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 9px;
  color: #f1f1f6;
  background: rgba(9, 10, 18, 0.55);
  font-size: 0.83rem;

  &::placeholder {
    color: #777b8d;
  }
`;

const CreatePlaylistButton = styled.button`
  min-height: 40px;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0 12px;
  border: 1px solid rgba(167, 142, 255, 0.3);
  border-radius: 9px;
  color: #eee9ff;
  background: rgba(117, 88, 207, 0.4);
  font-size: 0.78rem;
  font-weight: 650;

  &:disabled {
    cursor: wait;
    opacity: 0.6;
  }
`;

const SearchBox = styled.label`
  height: 44px;
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  padding: 0 13px;
  border: 1px solid rgba(177, 181, 216, 0.11);
  border-radius: 11px;
  color: #85899a;
  background: rgba(18, 20, 32, 0.76);

  &:focus-within {
    border-color: rgba(139, 92, 246, 0.42);
  }
`;

const SearchInput = styled.input`
  width: 100%;
  border: 0;
  outline: 0;
  color: #f1f1f6;
  background: transparent;
  font-size: 0.86rem;

  &::placeholder {
    color: #777b8d;
  }
`;

const SearchButton = styled.button`
  width: 46px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid rgba(167, 142, 255, 0.26);
  border-radius: 11px;
  color: #e8e2ff;
  background: rgba(117, 88, 207, 0.62);

  &:disabled {
    cursor: wait;
    opacity: 0.6;
  }
`;

const ContentGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 22px;

  @media (max-width: 850px) {
    grid-template-columns: 1fr;
  }
`;

const Section = styled.section`
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const SectionHeading = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  h2 {
    margin: 0;
    color: #e5e6ef;
    font-size: 1rem;
  }
`;

const DisclosureSection = styled(Section)`
  gap: 0;
`;

const DisclosureButton = styled.button`
  width: 100%;
  min-height: 42px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0;
  border: 0;
  color: inherit;
  background: transparent;
  text-align: left;

  h2 {
    flex: 1;
    margin: 0;
    color: #e5e6ef;
    font-size: 1rem;
  }

  &:focus-visible {
    border-radius: 6px;
    outline: 2px solid #a98aff;
    outline-offset: 3px;
  }
`;

const DisclosureCount = styled.span`
  color: #85899b;
  font-size: 0.76rem;
`;

const DisclosureChevron = styled(ChevronDown)<{ $expanded: boolean }>`
  flex: 0 0 auto;
  color: #a98aff;
  transform: rotate(${({ $expanded }) => ($expanded ? '180deg' : '0deg')});
  transition: transform 160ms ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const DisclosureContent = styled.div<{ $expanded: boolean }>`
  display: ${({ $expanded }) => ($expanded ? 'flex' : 'none')};
  flex-direction: column;
  gap: 12px;
  margin-top: 12px;
`;

const ItemList = styled.div`
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(177, 181, 216, 0.09);
  border-radius: 14px;
  overflow: hidden;
  background: rgba(16, 18, 29, 0.64);
`;

const ListItem = styled.div`
  min-height: 64px;
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 12px;

  & + & {
    border-top: 1px solid rgba(177, 181, 216, 0.07);
  }

  @media (max-width: 520px) {
    gap: 6px;
    padding: 8px;
  }
`;

const ItemImage = styled.div`
  width: 44px;
  height: 44px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border-radius: 8px;
  color: #c3b4ff;
  background: rgba(139, 92, 246, 0.12);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const ItemText = styled.div`
  min-width: 0;
  flex: 1;

  strong,
  span {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    color: #e5e6ef;
    font-size: 0.83rem;
    font-weight: 650;
  }

  span {
    margin-top: 4px;
    color: #85899b;
    font-size: 0.75rem;
  }
`;

const IconButton = styled.button`
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 10px;
  color: #c5c7d2;
  background: rgba(255, 255, 255, 0.025);

  &:hover:not(:disabled) {
    color: #ffffff;
    border-color: rgba(139, 92, 246, 0.34);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }
`;

const PlayTrackButton = styled(IconButton)`
  width: 34px;
  height: 34px;
  border: 0;
  color: #c9b9ff;
  background: transparent;
`;

const SpotifyExternalLink = styled.a`
  width: 32px;
  height: 32px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 8px;
  color: #85899b;

  &:hover,
  &:focus-visible {
    color: #c9b9ff;
    background: rgba(139, 92, 246, 0.1);
  }
`;

const LoadMoreButton = styled.button`
  width: 100%;
  min-height: 38px;
  margin-top: 12px;
  border: 1px solid rgba(139, 92, 246, 0.32);
  border-radius: 10px;
  color: #ded5ff;
  background: rgba(139, 92, 246, 0.09);
  font-size: 0.8rem;
  cursor: pointer;

  &:hover:not(:disabled),
  &:focus-visible {
    border-color: rgba(139, 92, 246, 0.6);
    background: rgba(139, 92, 246, 0.16);
  }

  &:disabled {
    cursor: wait;
    opacity: 0.6;
  }
`;

const EmptyMessage = styled.p`
  margin: 0;
  padding: 16px;
  border: 1px dashed rgba(177, 181, 216, 0.12);
  border-radius: 12px;
  color: #85899b;
  font-size: 0.82rem;
  text-align: center;
`;

const ResultSection = styled(Section)`
  grid-column: 1 / -1;
`;

const SmallGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
  gap: 10px;
`;

const CatalogCard = styled.article`
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 1px solid rgba(177, 181, 216, 0.09);
  border-radius: 13px;
  background: rgba(16, 18, 29, 0.64);
`;

const CatalogSelect = styled.button`
  min-width: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 0;
  border: 0;
  color: inherit;
  background: transparent;
  text-align: left;

  img,
  > div {
    width: 100%;
    aspect-ratio: 1;
    display: grid;
    place-items: center;
    overflow: hidden;
    border-radius: 9px;
    color: #c3b4ff;
    background: linear-gradient(145deg, rgba(139, 92, 246, 0.28), #171827);
    object-fit: cover;
  }

  strong {
    overflow: hidden;
    color: #e5e6ef;
    font-size: 0.8rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    overflow: hidden;
    margin-top: -8px;
    color: #85899b;
    font-size: 0.72rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:hover strong,
  &:focus-visible strong {
    color: #c9b9ff;
  }
`;

const CatalogActions = styled.div`
  display: flex;
  justify-content: flex-end;
`;

const PlaylistSuccess = styled.p`
  margin: -14px 0 0;
  color: #86d9bd;
  font-size: 0.78rem;
`;

const PermissionNotice = styled.p`
  margin: 0;
  color: #aeb1bf;
  font-size: 0.78rem;
  line-height: 1.5;
`;

function CatalogAlbum({ album, onSelect }: { album: SpotifyAlbum; onSelect?: () => void }) {
  return (
    <CatalogCard>
      <CatalogSelect type="button" onClick={onSelect} disabled={!onSelect} aria-label={`Abrir álbum ${album.name}`}>
        {getImageUrl(album.images)
          ? <img src={getImageUrl(album.images)} alt={`Portada de ${album.name}`} />
          : <div><AlbumIcon size={28} /></div>}
        <strong title={album.name}>{album.name}</strong>
        <span>{album.artists.map((artist) => artist.name).join(', ')}</span>
      </CatalogSelect>
      <CatalogActions>
        <SpotifyFavoriteButton uri={album.uri} item={album} label={album.name} />
      </CatalogActions>
    </CatalogCard>
  );
}

function CatalogArtist({ artist, onSelect }: { artist: SpotifyArtist; onSelect?: () => void }) {
  return (
    <CatalogCard>
      <CatalogSelect type="button" onClick={onSelect} disabled={!onSelect} aria-label={`Abrir artista ${artist.name}`}>
        {getImageUrl(artist.images)
          ? <img src={getImageUrl(artist.images)} alt={`Artista ${artist.name}`} />
          : <div><UserRound size={28} /></div>}
        <strong title={artist.name}>{artist.name}</strong>
        <span>Artista</span>
      </CatalogSelect>
      <CatalogActions>
        <SpotifyFavoriteButton uri={artist.uri} item={artist} label={artist.name} />
      </CatalogActions>
    </CatalogCard>
  );
}

function CatalogPlaylist({
  playlist,
  onSelect,
}: {
  playlist: SpotifyPlaylist;
  onSelect?: () => void;
}) {
  return (
    <CatalogCard>
      <CatalogSelect
        type="button"
        onClick={onSelect}
        disabled={!onSelect}
        aria-label={`Abrir playlist ${playlist.name}`}
      >
        {getImageUrl(playlist.images)
          ? <img src={getImageUrl(playlist.images)} alt={`Portada de ${playlist.name}`} />
          : <div><Disc3 size={28} /></div>}
        <strong title={playlist.name}>{playlist.name}</strong>
        <span>{playlist.description || 'Playlist de Spotify'}</span>
      </CatalogSelect>
      <CatalogActions>
        <SpotifyFavoriteButton uri={playlist.uri} item={playlist} label={playlist.name} />
      </CatalogActions>
    </CatalogCard>
  );
}

const PLAYLIST_CREATION_HINT =
  'Se guardará como privada en Spotify. Si ya tenías sesión, pulsa «Actualizar permisos» para habilitar estas acciones.';

const SPOTIFY_WEB_PLAYER_REQUIREMENTS =
  'El Web Playback SDK requiere Spotify Premium. En modo de desarrollo, Spotify también exige que la cuenta propietaria de la app tenga Premium y limita el acceso a cinco usuarios permitidos.';

function formatDuration(milliseconds: number) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(totalSeconds / 60)}:${(totalSeconds % 60).toString().padStart(2, '0')}`;
}

function getImageUrl(images: { url: string }[] | undefined) {
  return images?.[0]?.url;
}

export function SpotifyPage() {
  const [query, setQuery] = useState('');
  const [playlistName, setPlaylistName] = useState('');
  const [playlistNotice, setPlaylistNotice] = useState('');
  const [browseTarget, setBrowseTarget] = useState<SpotifyBrowseTarget | null>(null);
  const [arePlaylistsExpanded, setArePlaylistsExpanded] = useState(false);
  const [areSavedAlbumsExpanded, setAreSavedAlbumsExpanded] = useState(false);
  const [areFollowedArtistsExpanded, setAreFollowedArtistsExpanded] = useState(false);
  const activePlaybackSource = usePlaybackSourceStore((state) => state.activeSource);
  const isConfigured = useSpotifyStore((state) => state.isConfigured);
  const isInitializing = useSpotifyStore((state) => state.isInitializing);
  const isInitialized = useSpotifyStore((state) => state.isInitialized);
  const isSearching = useSpotifyStore((state) => state.isSearching);
  const isLoadingMorePlaylists = useSpotifyStore((state) => state.isLoadingMorePlaylists);
  const isLoadingMoreSearchTracks = useSpotifyStore((state) => state.isLoadingMoreSearchTracks);
  const isCreatingPlaylist = useSpotifyStore((state) => state.isCreatingPlaylist);
  const connectionStatus = useSpotifyStore((state) => state.connectionStatus);
  const sdkStatus = useSpotifyStore((state) => state.sdkStatus);
  const profile = useSpotifyStore((state) => state.profile);
  const playlists = useSpotifyStore((state) => state.playlists);
  const playlistsNext = useSpotifyStore((state) => state.playlistsNext);
  const savedAlbums = useSpotifyStore((state) => state.savedAlbums);
  const followedArtists = useSpotifyStore((state) => state.followedArtists);
  const searchResults = useSpotifyStore((state) => state.searchResults);
  const searchResultsQuery = useSpotifyStore((state) => state.searchResultsQuery);
  const playbackState = useSpotifyStore((state) => state.playbackState);
  const deviceId = useSpotifyStore((state) => state.deviceId);
  const spotifyError = useSpotifyStore((state) => state.spotifyError);
  const playbackError = useSpotifyStore((state) => state.playbackError);
  const initialize = useSpotifyStore((state) => state.initialize);
  const connect = useSpotifyStore((state) => state.connect);
  const disconnect = useSpotifyStore((state) => state.disconnect);
  const search = useSpotifyStore((state) => state.search);
  const loadMorePlaylists = useSpotifyStore((state) => state.loadMorePlaylists);
  const loadMoreSearchTracks = useSpotifyStore((state) => state.loadMoreSearchTracks);
  const createPlaylist = useSpotifyStore((state) => state.createPlaylist);
  const playTrack = useSpotifyStore((state) => state.playTrack);
  const playContext = useSpotifyStore((state) => state.playContext);
  const clearSpotifyError = useSpotifyStore((state) => state.clearSpotifyError);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearSpotifyError();
    await search(query);
  }

  async function handleCreatePlaylist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPlaylistNotice('');
    const playlist = await createPlaylist(playlistName);
    if (playlist) {
      setPlaylistName('');
      setPlaylistNotice(`Se creó la playlist privada «${playlist.name}».`);
    }
  }

  function openBrowseTarget(target: SpotifyBrowseTarget) {
    setBrowseTarget(target);
  }

  const currentTrack = playbackState?.track_window.current_track;
  const searchTracksPage = searchResults?.tracks;
  const nextSearchOffset = searchTracksPage
    ? searchTracksPage.offset !== undefined
      ? searchTracksPage.offset + (searchTracksPage.limit ?? 5)
      : searchTracksPage.items.length
    : 0;
  const hasMoreSearchTracks = Boolean(searchTracksPage?.next)
    || Boolean(
      searchTracksPage
      && searchTracksPage.total > searchTracksPage.items.length
      && nextSearchOffset < 1000,
    );

  return (
    <Page>
      <Heading>
        <h1>Spotify</h1>
        <p>Conecta tu cuenta para explorar y organizar música en Spotify.</p>
      </Heading>

      <Notice>
        {SPOTIFY_WEB_PLAYER_REQUIREMENTS}
      </Notice>

      {!isConfigured && (
        <ErrorMessage role="status">
          Falta configurar el Client ID público. Crea un archivo <code>.env.local</code> a partir
          de <code>.env.example</code>, completa <code>VITE_SPOTIFY_CLIENT_ID</code> y registra
          la URI de retorno en Spotify Developer Dashboard.
        </ErrorMessage>
      )}

      {spotifyError && <ErrorMessage role="alert">{spotifyError}</ErrorMessage>}
      {playbackError && <ErrorMessage role="alert">{playbackError}</ErrorMessage>}

      {connectionStatus === 'disconnected' ? (
        <ConnectCard>
          <div>
            <Wifi size={30} color="#a98aff" aria-hidden="true" />
            <h2>{isInitializing ? 'Conectando con Spotify…' : 'Conecta tu cuenta'}</h2>
            <p>
              La autorización usa OAuth 2.0 Authorization Code con PKCE. No se necesita ni se
              almacena un Client Secret en el navegador.
            </p>
            <ConnectButton
              type="button"
              disabled={!isConfigured || isInitializing}
              onClick={() => void connect()}
            >
              {isInitializing && <LoaderCircle size={16} />}
              Conectar Spotify
            </ConnectButton>
          </div>
        </ConnectCard>
      ) : (
        <>
          <ConnectionHeader>
            <Profile>
              <Avatar>
                {profile?.images[0]
                  ? <img src={profile.images[0].url} alt="" />
                  : <UserRound size={20} aria-hidden="true" />}
              </Avatar>
              <ProfileText>
                <p>{profile?.display_name || 'Cuenta conectada'}</p>
                <span>Conectado a Spotify</span>
              </ProfileText>
            </Profile>
            <ConnectionActions>
              <UpdatePermissionsButton type="button" onClick={() => void connect()}>
                Actualizar permisos
              </UpdatePermissionsButton>
              <DisconnectButton type="button" onClick={disconnect}>
                <LogOut size={15} />
                Desconectar
              </DisconnectButton>
            </ConnectionActions>
          </ConnectionHeader>
          <PermissionNotice>{PLAYLIST_CREATION_HINT}</PermissionNotice>

          <PlayerCard>
            <PlayerInfo>
              <strong>
                {sdkStatus === 'ready'
                  ? 'Spotify Web Player listo'
                  : sdkStatus === 'connecting'
                    ? 'Preparando dispositivo Spotify…'
                    : 'Reproductor Spotify no disponible'}
              </strong>
              <span>
                {currentTrack
                  ? `${currentTrack.name} · ${currentTrack.artists.map((artist) => artist.name).join(', ')}`
                  : deviceId ? 'Dispositivo de navegador activo' : 'Conecta Spotify Premium para reproducir'}
              </span>
              <PlayerDetails aria-label="Fuente y dispositivo de reproducción">
                <PlayerDetail>
                  Fuente activa: {activePlaybackSource === 'spotify'
                    ? 'Spotify'
                    : activePlaybackSource === 'local'
                      ? 'Música local'
                      : 'ninguna'}
                </PlayerDetail>
                <PlayerDetail>
                  Dispositivo: {deviceId ? 'ARKLONE MUSIC · este navegador' : 'no conectado'}
                </PlayerDetail>
              </PlayerDetails>
            </PlayerInfo>
          </PlayerCard>

          {browseTarget && (
            <SpotifyBrowsePanel
              key={`${browseTarget.kind}:${browseTarget.item.id}`}
              target={browseTarget}
              canPlay={sdkStatus === 'ready'}
              onClose={() => setBrowseTarget(null)}
              onPlayTrack={(track, queue, index, contextUri) => (
                void playTrack(track, queue, index, contextUri)
              )}
              onPlayContext={(uri, queue) => void playContext(uri, queue)}
              onSelectAlbum={(album) => openBrowseTarget({ kind: 'album', item: album })}
            />
          )}

          <SearchForm onSubmit={(event) => void handleSearch(event)}>
            <SearchBox>
              <Search size={17} aria-hidden="true" />
              <SearchInput
                type="search"
                aria-label="Buscar en Spotify"
                placeholder="Buscar canciones, álbumes, artistas o playlists"
                value={query}
                onChange={(event) => {
                  const nextQuery = event.currentTarget.value;
                  setQuery(nextQuery);
                  if (!nextQuery.trim()) {
                    void search('');
                  }
                }}
              />
            </SearchBox>
            <SearchButton
              type="submit"
              disabled={isSearching || !query.trim()}
              aria-label={isSearching ? 'Buscando en Spotify' : 'Buscar'}
              aria-busy={isSearching}
            >
              {isSearching ? <LoaderCircle size={18} /> : <Search size={18} />}
            </SearchButton>
          </SearchForm>
          {isSearching && (
            <Notice role="status" aria-live="polite">
              Buscando canciones, álbumes, artistas y playlists…
            </Notice>
          )}

          <PlaylistCreateForm onSubmit={(event) => void handleCreatePlaylist(event)}>
            <PlaylistNameInput
              type="text"
              aria-label="Nombre de la nueva playlist de Spotify"
              placeholder="Nombre de una playlist nueva"
              maxLength={100}
              value={playlistName}
              onChange={(event) => setPlaylistName(event.currentTarget.value)}
            />
            <CreatePlaylistButton
              type="submit"
              disabled={isCreatingPlaylist || !playlistName.trim()}
            >
              {isCreatingPlaylist ? <LoaderCircle size={16} /> : <Plus size={16} />}
              Crear playlist privada
            </CreatePlaylistButton>
          </PlaylistCreateForm>
          {playlistNotice && <PlaylistSuccess role="status">{playlistNotice}</PlaylistSuccess>}

          {searchResults && (
            <ContentGrid>
              <ResultSection>
                <SectionHeading><h2>Canciones</h2></SectionHeading>
                {searchResults.tracks.items.length > 0 ? (
                  <ItemList>
                    {searchResults.tracks.items.map((track, index) => (
                      <ListItem key={track.uri}>
                        <ItemImage>
                          {getImageUrl(track.album.images)
                            ? <img src={getImageUrl(track.album.images)} alt="" />
                            : <Disc3 size={19} />}
                        </ItemImage>
                        <ItemText>
                          <strong title={track.name}>{track.name}</strong>
                          <span>{track.artists.map((artist) => artist.name).join(', ')} · {formatDuration(track.duration_ms)}</span>
                        </ItemText>
                        <SpotifyTrackLibraryActions track={track} />
                        <PlayTrackButton
                          type="button"
                          aria-label={`Reproducir ${track.name} en Spotify`}
                          disabled={track.is_playable === false || sdkStatus !== 'ready'}
                          onClick={() => void playTrack(
                            track,
                            searchResults.tracks.items,
                            index,
                            undefined,
                            searchResultsQuery ?? undefined,
                          )}
                        >
                          <Play size={16} fill="currentColor" />
                        </PlayTrackButton>
                      </ListItem>
                    ))}
                  </ItemList>
                ) : <EmptyMessage>No se encontraron canciones.</EmptyMessage>}
                {hasMoreSearchTracks && (
                  <LoadMoreButton
                    type="button"
                    disabled={isSearching || isLoadingMoreSearchTracks}
                    onClick={() => void loadMoreSearchTracks()}
                  >
                    {isLoadingMoreSearchTracks ? 'Cargando canciones…' : 'Mostrar más canciones'}
                  </LoadMoreButton>
                )}
              </ResultSection>

              <ResultSection>
                <SectionHeading><h2>Álbumes</h2></SectionHeading>
                {searchResults.albums.items.length > 0
                  ? <SmallGrid>{searchResults.albums.items.map((album) => (
                    <CatalogAlbum
                      key={album.id}
                      album={album}
                      onSelect={() => void openBrowseTarget({ kind: 'album', item: album })}
                    />
                  ))}</SmallGrid>
                  : <EmptyMessage>No se encontraron álbumes.</EmptyMessage>}
              </ResultSection>

              <ResultSection>
                <SectionHeading><h2>Artistas</h2></SectionHeading>
                {searchResults.artists.items.length > 0
                  ? <SmallGrid>{searchResults.artists.items.map((artist) => (
                    <CatalogArtist
                      key={artist.id}
                      artist={artist}
                      onSelect={() => void openBrowseTarget({ kind: 'artist', item: artist })}
                    />
                  ))}</SmallGrid>
                  : <EmptyMessage>No se encontraron artistas.</EmptyMessage>}
              </ResultSection>

              <ResultSection>
                <SectionHeading><h2>Playlists</h2></SectionHeading>
                {searchResults.playlists.items.length > 0
                  ? <SmallGrid>{searchResults.playlists.items.map((playlist) => (
                    <CatalogPlaylist
                      key={playlist.id}
                      playlist={playlist}
                      onSelect={() => openBrowseTarget({ kind: 'playlist', item: playlist })}
                    />
                  ))}</SmallGrid>
                  : <EmptyMessage>No se encontraron playlists.</EmptyMessage>}
              </ResultSection>
            </ContentGrid>
          )}

          <ContentGrid>
            <DisclosureSection>
              <DisclosureButton
                type="button"
                aria-expanded={arePlaylistsExpanded}
                aria-controls="spotify-playlists-content"
                onClick={() => setArePlaylistsExpanded((expanded) => !expanded)}
              >
                <h2>Playlists</h2>
                <DisclosureCount>
                  {playlists.length}{playlistsNext ? ' cargadas' : ''}
                </DisclosureCount>
                <DisclosureChevron $expanded={arePlaylistsExpanded} size={18} aria-hidden="true" />
              </DisclosureButton>
              <DisclosureContent id="spotify-playlists-content" $expanded={arePlaylistsExpanded}>
                {playlists.length > 0 ? (
                  <ItemList>
                    {playlists.map((playlist) => (
                      <ListItem key={playlist.id}>
                        <ItemImage>
                          {getImageUrl(playlist.images)
                            ? <img src={getImageUrl(playlist.images)} alt="" />
                            : <Disc3 size={19} />}
                        </ItemImage>
                        <ItemText>
                          <DetailTitleButton
                            type="button"
                            title={playlist.name}
                            onClick={() => void openBrowseTarget({ kind: 'playlist', item: playlist })}
                          >
                            {playlist.name}
                          </DetailTitleButton>
                          <span>
                            {typeof playlist.tracks?.total === 'number'
                              ? `${playlist.tracks.total} canciones`
                              : 'Cantidad no disponible'}
                          </span>
                        </ItemText>
                        <SpotifyFavoriteButton
                          uri={playlist.uri}
                          item={playlist}
                          label={playlist.name}
                        />
                        <SpotifyExternalLink
                          href={playlist.external_urls.spotify}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Abrir ${playlist.name} en Spotify`}
                        >
                          <ExternalLinkIcon size={15} />
                        </SpotifyExternalLink>
                      </ListItem>
                    ))}
                  </ItemList>
                ) : <EmptyMessage>No hay playlists visibles en esta cuenta.</EmptyMessage>}
                {playlistsNext && (
                  <LoadMoreButton
                    type="button"
                    disabled={isLoadingMorePlaylists}
                    onClick={() => void loadMorePlaylists()}
                  >
                    {isLoadingMorePlaylists ? 'Cargando…' : 'Cargar más playlists'}
                  </LoadMoreButton>
                )}
              </DisclosureContent>
            </DisclosureSection>

            <DisclosureSection>
              <DisclosureButton
                type="button"
                aria-expanded={areSavedAlbumsExpanded}
                aria-controls="spotify-saved-albums-content"
                onClick={() => setAreSavedAlbumsExpanded((expanded) => !expanded)}
              >
                <h2>Álbumes guardados</h2>
                <DisclosureCount>{savedAlbums.length}</DisclosureCount>
                <DisclosureChevron $expanded={areSavedAlbumsExpanded} size={18} aria-hidden="true" />
              </DisclosureButton>
              <DisclosureContent id="spotify-saved-albums-content" $expanded={areSavedAlbumsExpanded}>
                {savedAlbums.length > 0
                  ? <SmallGrid>{savedAlbums.map((album) => (
                    <CatalogAlbum
                      key={album.id}
                      album={album}
                      onSelect={() => void openBrowseTarget({ kind: 'album', item: album })}
                    />
                  ))}</SmallGrid>
                  : <EmptyMessage>No hay álbumes guardados para mostrar.</EmptyMessage>}
              </DisclosureContent>
            </DisclosureSection>

            <DisclosureSection>
              <DisclosureButton
                type="button"
                aria-expanded={areFollowedArtistsExpanded}
                aria-controls="spotify-followed-artists-content"
                onClick={() => setAreFollowedArtistsExpanded((expanded) => !expanded)}
              >
                <h2>Artistas seguidos</h2>
                <DisclosureCount>{followedArtists.length}</DisclosureCount>
                <DisclosureChevron $expanded={areFollowedArtistsExpanded} size={18} aria-hidden="true" />
              </DisclosureButton>
              <DisclosureContent id="spotify-followed-artists-content" $expanded={areFollowedArtistsExpanded}>
                {followedArtists.length > 0
                  ? <SmallGrid>{followedArtists.map((artist) => (
                    <CatalogArtist
                      key={artist.id}
                      artist={artist}
                      onSelect={() => void openBrowseTarget({ kind: 'artist', item: artist })}
                    />
                  ))}</SmallGrid>
                  : <EmptyMessage>No hay artistas seguidos para mostrar.</EmptyMessage>}
              </DisclosureContent>
            </DisclosureSection>
          </ContentGrid>
        </>
      )}

      {!isInitialized && isInitializing && (
        <Notice>Validando la sesión y consultando el perfil de Spotify…</Notice>
      )}
      {!deviceId && connectionStatus === 'connected' && (
        <Notice>{SPOTIFY_WEB_PLAYER_REQUIREMENTS}</Notice>
      )}
    </Page>
  );
}
