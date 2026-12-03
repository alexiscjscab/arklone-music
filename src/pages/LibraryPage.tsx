import { useEffect, useMemo, useState } from 'react';
import {
  Album as AlbumIcon,
  Disc3,
  LoaderCircle,
  Music2,
  Pause,
  Play,
  Search,
  UserRound,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  SpotifyBrowsePanel,
  type SpotifyBrowseTarget,
} from '../features/spotify/components/SpotifyBrowsePanel';
import { SpotifyTrackLibraryActions } from '../features/spotify/components/SpotifyLibraryActions';
import { useLocalLibraryStore } from '../features/local-library/store/localLibraryStore';
import { useLocalPlayerStore } from '../features/local-library/store/localPlayerStore';
import { useSpotifyStore } from '../features/spotify/store/spotifyStore';
import type { SpotifyAlbum, SpotifyArtist, SpotifyPlaylist } from '../features/spotify/types';
import {
  sortLocalTracks,
  sortSpotifyTracks,
  type LibraryTrackSort,
} from './libraryTrackSorting';
import {
  Page,
  Heading,
  SummaryGrid,
  SummaryCard,
  Toolbar,
  SourceFilters,
  FilterButton,
  SearchBox,
  SearchInput,
  SortSelect,
  Section,
  SectionHeading,
  DisclosureSection,
  DisclosureButton,
  DisclosureChevron,
  DisclosureContent,
  TrackList,
  TrackRow,
  TrackArtwork,
  TrackText,
  TrackDuration,
  IconButton,
  CollectionGrid,
  CollectionCard,
  CollectionArtwork,
  EmptyState,
  Notice,
  ErrorNotice,
  ActionLink,
  LoadMoreButton,
} from './LibraryPage.styles';

type SourceFilter = 'all' | 'local' | 'spotify';

function getImageUrl(images: { url: string }[] | undefined) {
  return images?.[0]?.url;
}

function formatDuration(seconds: number | null) {
  if (seconds === null || !Number.isFinite(seconds)) {
    return '--:--';
  }

  return `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
}

function matchesQuery(values: Array<string | null | undefined>, query: string) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  return !normalizedQuery || values.filter(Boolean).join(' ').toLocaleLowerCase().includes(normalizedQuery);
}

function isLibraryTrackSort(value: string): value is LibraryTrackSort {
  return value === 'title' || value === 'artist' || value === 'addedAt';
}

export function LibraryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [sortBy, setSortBy] = useState<LibraryTrackSort>('title');
  const [query, setQuery] = useState(urlQuery);
  const [browseTarget, setBrowseTarget] = useState<SpotifyBrowseTarget | null>(null);
  const [areSavedAlbumsExpanded, setAreSavedAlbumsExpanded] = useState(false);
  const [areFollowedArtistsExpanded, setAreFollowedArtistsExpanded] = useState(false);

  const localTracks = useLocalLibraryStore((state) => state.tracks);
  const localIsHydrating = useLocalLibraryStore((state) => state.isHydrating);
  const localStorageError = useLocalLibraryStore((state) => state.storageError);
  const currentLocalTrackId = useLocalPlayerStore((state) => state.currentTrackId);
  const localIsPlaying = useLocalPlayerStore((state) => state.isPlaying);
  const playLocalTrack = useLocalPlayerStore((state) => state.playTrack);
  const toggleLocalPlayback = useLocalPlayerStore((state) => state.togglePlay);

  const connectionStatus = useSpotifyStore((state) => state.connectionStatus);
  const isSpotifyInitializing = useSpotifyStore((state) => state.isInitializing);
  const isSpotifyInitialized = useSpotifyStore((state) => state.isInitialized);
  const sdkStatus = useSpotifyStore((state) => state.sdkStatus);
  const spotifyError = useSpotifyStore((state) => state.spotifyError);
  const playlists = useSpotifyStore((state) => state.playlists);
  const playlistsNext = useSpotifyStore((state) => state.playlistsNext);
  const isLoadingMorePlaylists = useSpotifyStore((state) => state.isLoadingMorePlaylists);
  const savedTracks = useSpotifyStore((state) => state.savedTracks);
  const savedTracksTotal = useSpotifyStore((state) => state.savedTracksTotal);
  const savedTrackAddedAt = useSpotifyStore((state) => state.savedTrackAddedAt);
  const savedTracksNext = useSpotifyStore((state) => state.savedTracksNext);
  const isLoadingMoreSavedTracks = useSpotifyStore((state) => state.isLoadingMoreSavedTracks);
  const savedAlbums = useSpotifyStore((state) => state.savedAlbums);
  const followedArtists = useSpotifyStore((state) => state.followedArtists);
  const playSpotifyTrack = useSpotifyStore((state) => state.playTrack);
  const playSpotifyContext = useSpotifyStore((state) => state.playContext);
  const loadMorePlaylists = useSpotifyStore((state) => state.loadMorePlaylists);
  const loadMoreSavedTracks = useSpotifyStore((state) => state.loadMoreSavedTracks);
  const initializeSpotify = useSpotifyStore((state) => state.initialize);

  useEffect(() => {
    void initializeSpotify();
  }, [initializeSpotify]);

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    if (urlQuery.trim()) {
      setAreSavedAlbumsExpanded(true);
      setAreFollowedArtistsExpanded(true);
    }
  }, [urlQuery]);

  const visibleLocalTracks = useMemo(
    () => sortLocalTracks(
      localTracks.filter((track) => matchesQuery(
        [track.title, track.artist, track.album, track.file.name],
        query,
      )),
      sortBy,
    ),
    [localTracks, query, sortBy],
  );
  const visiblePlaylists = useMemo(
    () => playlists.filter((playlist) => matchesQuery([playlist.name, playlist.description], query)),
    [playlists, query],
  );
  const visibleSavedTracks = useMemo(
    () => sortSpotifyTracks(
      savedTracks.filter((track) => matchesQuery([
        track.name,
        track.album.name,
        ...track.artists.map((artist) => artist.name),
      ], query)),
      savedTrackAddedAt,
      sortBy,
    ),
    [savedTracks, savedTrackAddedAt, query, sortBy],
  );
  const visibleAlbums = useMemo(
    () => savedAlbums.filter((album) => matchesQuery([
      album.name,
      ...album.artists.map((artist) => artist.name),
    ], query)),
    [savedAlbums, query],
  );
  const visibleArtists = useMemo(
    () => followedArtists.filter((artist) => matchesQuery([artist.name, ...(artist.genres ?? [])], query)),
    [followedArtists, query],
  );

  const showLocal = sourceFilter !== 'spotify';
  const showSpotify = sourceFilter !== 'local';
  const spotifyConnected = connectionStatus === 'connected';
  const canPlaySpotify = sdkStatus === 'ready';

  function openAlbum(album: SpotifyAlbum) {
    setBrowseTarget({ kind: 'album', item: album });
  }

  function openArtist(artist: SpotifyArtist) {
    setBrowseTarget({ kind: 'artist', item: artist });
  }

  function openPlaylist(playlist: SpotifyPlaylist) {
    setBrowseTarget({ kind: 'playlist', item: playlist });
  }

  return (
    <Page>
      <Heading>
        <h1>Mi biblioteca</h1>
        <p>Tu música local y tus colecciones de Spotify, con cada fuente reproduciéndose en su propio motor.</p>
      </Heading>

      <SummaryGrid aria-label="Resumen de la biblioteca">
        <SummaryCard><strong>{localTracks.length}</strong><span>Canciones locales</span></SummaryCard>
        <SummaryCard><strong>{savedTracksTotal}</strong><span>Canciones guardadas</span></SummaryCard>
        <SummaryCard><strong>{playlists.length}</strong><span>Playlists de Spotify</span></SummaryCard>
        <SummaryCard><strong>{savedAlbums.length}</strong><span>Álbumes guardados</span></SummaryCard>
      </SummaryGrid>

      <Toolbar>
        <SourceFilters aria-label="Filtrar por fuente">
          {([
            ['all', 'Todo'],
            ['local', 'Local'],
            ['spotify', 'Spotify'],
          ] as const).map(([filter, label]) => (
            <FilterButton
              key={filter}
              type="button"
              $active={sourceFilter === filter}
              aria-pressed={sourceFilter === filter}
              onClick={() => setSourceFilter(filter)}
            >
              {label}
            </FilterButton>
          ))}
        </SourceFilters>
        <SortSelect
          aria-label="Ordenar canciones por"
          value={sortBy}
          onChange={(event) => {
            const value = event.currentTarget.value;
            if (isLibraryTrackSort(value)) {
              setSortBy(value);
            }
          }}
        >
          <option value="title">Título (A-Z)</option>
          <option value="artist">Artista (A-Z)</option>
          <option value="addedAt">Fecha agregada (más recientes)</option>
        </SortSelect>
        <SearchBox>
          <Search size={17} aria-hidden="true" />
          <SearchInput
            type="search"
            aria-label="Buscar en mi biblioteca"
            placeholder="Buscar canción, álbum, artista o playlist"
            value={query}
            onChange={(event) => {
              const nextQuery = event.currentTarget.value;
              setQuery(nextQuery);
              setSearchParams((currentParams) => {
                const nextParams = new URLSearchParams(currentParams);
                if (nextQuery.trim()) {
                  nextParams.set('q', nextQuery);
                } else {
                  nextParams.delete('q');
                }
                return nextParams;
              }, { replace: true });
            }}
          />
        </SearchBox>
      </Toolbar>

      {localStorageError && <ErrorNotice role="alert">{localStorageError}</ErrorNotice>}
      {spotifyConnected && spotifyError && <ErrorNotice role="alert">{spotifyError}</ErrorNotice>}
      {browseTarget && (
        <SpotifyBrowsePanel
          key={`${browseTarget.kind}:${browseTarget.item.id}`}
          target={browseTarget}
          canPlay={canPlaySpotify}
          onClose={() => setBrowseTarget(null)}
          onPlayTrack={(track, queue, index, contextUri) => (
            void playSpotifyTrack(track, queue, index, contextUri)
          )}
          onPlayContext={(uri, queue) => void playSpotifyContext(uri, queue)}
          onSelectAlbum={openAlbum}
        />
      )}

      {showLocal && (
        <Section>
          <SectionHeading>
            <h2>Música local</h2>
            <span>{visibleLocalTracks.length} de {localTracks.length}</span>
          </SectionHeading>
          {localIsHydrating ? (
            <Notice>Cargando la música guardada en este dispositivo…</Notice>
          ) : visibleLocalTracks.length > 0 ? (
            <TrackList aria-label="Canciones locales de la biblioteca">
              {visibleLocalTracks.map((track) => {
                const isCurrentTrack = track.id === currentLocalTrackId;
                const isCurrentTrackPlaying = isCurrentTrack && localIsPlaying;

                return (
                  <TrackRow key={track.id}>
                    <TrackArtwork>
                      {track.artwork
                        ? <img src={track.artwork} alt="" />
                        : <Music2 size={19} aria-hidden="true" />}
                    </TrackArtwork>
                    <TrackText>
                      <strong title={track.title}>{track.title}</strong>
                      <span title={`${track.artist} · ${track.album || 'Álbum desconocido'}`}>
                        {track.artist} · {track.album || 'Álbum desconocido'}
                      </span>
                    </TrackText>
                    <TrackDuration>{formatDuration(track.duration)}</TrackDuration>
                    <IconButton
                      type="button"
                      aria-label={`${isCurrentTrackPlaying ? 'Pausar' : 'Reproducir'} ${track.title}`}
                      onClick={() => {
                        if (isCurrentTrack) {
                          void toggleLocalPlayback();
                        } else {
                          void playLocalTrack(track.id);
                        }
                      }}
                    >
                      {isCurrentTrackPlaying
                        ? <Pause size={16} fill="currentColor" />
                        : <Play size={16} fill="currentColor" />}
                    </IconButton>
                  </TrackRow>
                );
              })}
            </TrackList>
          ) : (
            <EmptyState>
              <div>
                <strong>{localTracks.length > 0 ? 'No encontramos canciones' : 'Tu música local aparecerá aquí'}</strong>
                <p>
                  {localTracks.length > 0
                    ? 'Prueba con otro término de búsqueda.'
                    : 'Importa archivos desde Música local para reunirlos en esta vista.'}
                </p>
              </div>
            </EmptyState>
          )}
          {localTracks.length === 0 && !localIsHydrating && (
            <ActionLink type="button" onClick={() => navigate('/local')}>Ir a Música local</ActionLink>
          )}
        </Section>
      )}

      {showSpotify && (
        <Section>
          <SectionHeading>
            <h2>Spotify</h2>
            {spotifyConnected && (
              <span>{visibleSavedTracks.length + visiblePlaylists.length + visibleAlbums.length + visibleArtists.length} elementos</span>
            )}
          </SectionHeading>
          {!isSpotifyInitialized || isSpotifyInitializing ? (
            <Notice role="status" aria-live="polite">
              Consultando tus colecciones de Spotify…
            </Notice>
          ) : !spotifyConnected ? (
            <EmptyState>
              <div>
                <strong>Conecta Spotify para ver tus colecciones</strong>
                <p>Las canciones, playlists, álbumes y artistas guardados aparecerán aquí.</p>
                <ActionLink type="button" onClick={() => navigate('/spotify')}>
                  Conectar Spotify
                </ActionLink>
              </div>
            </EmptyState>
          ) : (
            <>
              {visibleSavedTracks.length > 0 && (
                <Section>
                  <SectionHeading>
                    <h2>Canciones guardadas</h2>
                    <span>{savedTracks.length} cargadas de {savedTracksTotal}</span>
                  </SectionHeading>
                  <TrackList aria-label="Canciones guardadas de Spotify">
                    {visibleSavedTracks.map((track, index) => (
                      <TrackRow key={track.uri}>
                        <TrackArtwork>
                          {getImageUrl(track.album.images)
                            ? <img src={getImageUrl(track.album.images)} alt="" />
                            : <Disc3 size={19} aria-hidden="true" />}
                        </TrackArtwork>
                        <TrackText>
                          <strong title={track.name}>{track.name}</strong>
                          <span title={`${track.artists.map((artist) => artist.name).join(', ')} · ${track.album.name}`}>
                            {track.artists.map((artist) => artist.name).join(', ')} · {track.album.name}
                          </span>
                        </TrackText>
                        <TrackDuration>{formatDuration(track.duration_ms / 1000)}</TrackDuration>
                        <SpotifyTrackLibraryActions track={track} />
                        <IconButton
                          type="button"
                          aria-label={`Reproducir ${track.name} en Spotify`}
                          disabled={!canPlaySpotify || track.is_playable === false}
                          onClick={() => void playSpotifyTrack(track, visibleSavedTracks, index)}
                        >
                          <Play size={16} fill="currentColor" />
                        </IconButton>
                      </TrackRow>
                    ))}
                  </TrackList>
                </Section>
              )}
              {savedTracksNext && (
                <LoadMoreButton
                  type="button"
                  disabled={isLoadingMoreSavedTracks}
                  aria-busy={isLoadingMoreSavedTracks}
                  onClick={() => void loadMoreSavedTracks()}
                >
                  {isLoadingMoreSavedTracks
                    ? <><LoaderCircle size={15} aria-hidden="true" /> Cargando canciones…</>
                    : `Cargar más canciones (${Math.max(0, savedTracksTotal - savedTracks.length)} restantes)`}
                </LoadMoreButton>
              )}

              {visiblePlaylists.length > 0 && (
                <TrackList aria-label="Playlists de Spotify">
                  {visiblePlaylists.map((playlist) => (
                    <TrackRow key={playlist.id}>
                      <TrackArtwork>
                        {getImageUrl(playlist.images)
                          ? <img src={getImageUrl(playlist.images)} alt="" />
                          : <Disc3 size={19} aria-hidden="true" />}
                      </TrackArtwork>
                      <TrackText>
                        <strong title={playlist.name}>{playlist.name}</strong>
                        <span>Playlist · Spotify</span>
                      </TrackText>
                      <IconButton
                        type="button"
                        aria-label={`Abrir playlist ${playlist.name}`}
                        onClick={() => openPlaylist(playlist)}
                      >
                        <Disc3 size={16} />
                      </IconButton>
                    </TrackRow>
                  ))}
                </TrackList>
              )}
              {playlistsNext && (
                <LoadMoreButton
                  type="button"
                  disabled={isLoadingMorePlaylists}
                  onClick={() => void loadMorePlaylists()}
                >
                  {isLoadingMorePlaylists ? 'Cargando…' : 'Cargar más playlists'}
                </LoadMoreButton>
              )}

              {visibleAlbums.length > 0 && (
                <DisclosureSection>
                  <DisclosureButton
                    type="button"
                    aria-expanded={areSavedAlbumsExpanded}
                    aria-controls="saved-albums-content"
                    onClick={() => setAreSavedAlbumsExpanded((expanded) => !expanded)}
                  >
                    <h2>Álbumes guardados</h2>
                    <span>{visibleAlbums.length} de {savedAlbums.length}</span>
                    <DisclosureChevron $expanded={areSavedAlbumsExpanded} size={18} aria-hidden="true" />
                  </DisclosureButton>
                  <DisclosureContent id="saved-albums-content" $expanded={areSavedAlbumsExpanded}>
                    <CollectionGrid>
                      {visibleAlbums.map((album) => (
                        <CollectionCard key={album.id} type="button" onClick={() => openAlbum(album)}>
                          <CollectionArtwork>
                            {getImageUrl(album.images)
                              ? <img src={getImageUrl(album.images)} alt="" />
                              : <AlbumIcon size={28} />}
                          </CollectionArtwork>
                          <strong title={album.name}>{album.name}</strong>
                          <span>{album.artists.map((artist) => artist.name).join(', ')}</span>
                        </CollectionCard>
                      ))}
                    </CollectionGrid>
                  </DisclosureContent>
                </DisclosureSection>
              )}

              {visibleArtists.length > 0 && (
                <DisclosureSection>
                  <DisclosureButton
                    type="button"
                    aria-expanded={areFollowedArtistsExpanded}
                    aria-controls="followed-artists-content"
                    onClick={() => setAreFollowedArtistsExpanded((expanded) => !expanded)}
                  >
                    <h2>Artistas seguidos</h2>
                    <span>{visibleArtists.length} de {followedArtists.length}</span>
                    <DisclosureChevron $expanded={areFollowedArtistsExpanded} size={18} aria-hidden="true" />
                  </DisclosureButton>
                  <DisclosureContent id="followed-artists-content" $expanded={areFollowedArtistsExpanded}>
                    <CollectionGrid>
                      {visibleArtists.map((artist) => (
                        <CollectionCard key={artist.id} type="button" onClick={() => openArtist(artist)}>
                          <CollectionArtwork>
                            {getImageUrl(artist.images)
                              ? <img src={getImageUrl(artist.images)} alt="" />
                              : <UserRound size={28} />}
                          </CollectionArtwork>
                          <strong title={artist.name}>{artist.name}</strong>
                          <span>Artista</span>
                        </CollectionCard>
                      ))}
                    </CollectionGrid>
                  </DisclosureContent>
                </DisclosureSection>
              )}

              {visibleSavedTracks.length === 0
                && visiblePlaylists.length === 0
                && visibleAlbums.length === 0
                && visibleArtists.length === 0 && (
                <EmptyState>
                  <div>
                    <strong>{savedTracks.length + playlists.length + savedAlbums.length + followedArtists.length > 0
                      ? 'No encontramos resultados'
                      : 'Tu biblioteca de Spotify está vacía'}</strong>
                    <p>
                      {savedTracks.length + playlists.length + savedAlbums.length + followedArtists.length > 0
                        ? 'Prueba con otro término de búsqueda.'
                        : 'Guarda canciones, playlists, álbumes o artistas en Spotify para verlos aquí.'}
                    </p>
                  </div>
                </EmptyState>
              )}
              {savedTracks.length === 0
                && playlists.length === 0
                && savedAlbums.length === 0
                && followedArtists.length === 0 && (
                <ActionLink type="button" onClick={() => navigate('/spotify')}>Explorar Spotify</ActionLink>
              )}
            </>
          )}
        </Section>
      )}

    </Page>
  );
}
