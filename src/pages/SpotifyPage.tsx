import { useEffect, useState, type FormEvent } from 'react';
import {
  Album as AlbumIcon,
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
import {
  Page,
  Heading,
  Notice,
  ErrorMessage,
  ConnectCard,
  ConnectButton,
  ConnectionHeader,
  ConnectionActions,
  Profile,
  Avatar,
  ProfileText,
  DisconnectButton,
  UpdatePermissionsButton,
  PlayerCard,
  PlayerInfo,
  PlayerDetails,
  PlayerDetail,
  DetailTitleButton,
  SearchForm,
  PlaylistCreateForm,
  PlaylistNameInput,
  CreatePlaylistButton,
  SearchBox,
  SearchInput,
  SearchButton,
  ContentGrid,
  SectionHeading,
  DisclosureSection,
  DisclosureButton,
  DisclosureCount,
  DisclosureChevron,
  DisclosureContent,
  ItemList,
  ListItem,
  ItemImage,
  ItemText,
  PlayTrackButton,
  SpotifyExternalLink,
  LoadMoreButton,
  EmptyMessage,
  ResultSection,
  SmallGrid,
  CatalogCard,
  CatalogSelect,
  CatalogActions,
  PlaylistSuccess,
  PermissionNotice,
} from './SpotifyPage.styles';

import type { SpotifyAlbum, SpotifyArtist, SpotifyPlaylist } from '../features/spotify/types';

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
