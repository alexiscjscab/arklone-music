import { useEffect, useRef, useState } from 'react';
import {
  Album as AlbumIcon,
  ArrowLeft,
  Disc3,
  ExternalLink as ExternalLinkIcon,
  Play,
  UserRound,
} from 'lucide-react';
import styled from 'styled-components';
import {
  getAlbumTracks,
  getArtistAlbums,
  getPathFromNext,
  getPlaylistItems,
  SpotifyApiError,
} from '../services/spotifyApi';
import { SpotifyFavoriteButton, SpotifyTrackLibraryActions } from './SpotifyLibraryActions';
import { useSpotifyStore } from '../store/spotifyStore';
import type {
  SpotifyAlbum,
  SpotifyAlbumTrack,
  SpotifyArtist,
  SpotifyPlaylist,
  SpotifyPlaylistItem,
  SpotifyTrack,
} from '../types';

export type SpotifyBrowseTarget =
  | { kind: 'playlist'; item: SpotifyPlaylist }
  | { kind: 'album'; item: SpotifyAlbum }
  | { kind: 'artist'; item: SpotifyArtist };

interface SpotifyBrowsePanelProps {
  target: SpotifyBrowseTarget;
  canPlay: boolean;
  onClose: () => void;
  onPlayTrack: (
    track: SpotifyTrack,
    queue: SpotifyTrack[],
    queueIndex: number,
    contextUri: string,
  ) => void;
  onPlayContext: (contextUri: string, queue: SpotifyTrack[]) => void;
  onSelectAlbum: (album: SpotifyAlbum) => void;
}

const Panel = styled.section`
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 18px;
  border: 1px solid rgba(139, 92, 246, 0.18);
  border-radius: 16px;
  background:
    radial-gradient(circle at 8% 0%, rgba(139, 92, 246, 0.1), transparent 18rem),
    rgba(18, 20, 32, 0.76);
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;

  @media (max-width: 520px) {
    align-items: flex-start;
    flex-wrap: wrap;
  }
`;

const Artwork = styled.div`
  width: 92px;
  height: 92px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border-radius: 12px;
  color: #c3b4ff;
  background: rgba(139, 92, 246, 0.12);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  @media (max-width: 520px) {
    width: 72px;
    height: 72px;
  }
`;

const Info = styled.div`
  min-width: 0;
  flex: 1;

  > span {
    color: #a98aff;
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }

  h2 {
    overflow: hidden;
    margin: 5px 0;
    color: #f0eff7;
    font-size: 1.2rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  p {
    margin: 0;
    color: #9296a8;
    font-size: 0.8rem;
  }
`;

const Actions = styled.div`
  display: flex;
  flex: 0 0 auto;
  gap: 8px;

  @media (max-width: 520px) {
    width: 100%;
  }
`;

const ActionButton = styled.button`
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0 12px;
  border: 1px solid rgba(167, 142, 255, 0.26);
  border-radius: 10px;
  color: #eee9ff;
  background: rgba(117, 88, 207, 0.35);
  font-size: 0.78rem;
  font-weight: 650;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: rgba(117, 88, 207, 0.58);
  }

  &:disabled {
    cursor: wait;
    opacity: 0.55;
  }
`;

const Message = styled.p`
  margin: 0;
  padding: 12px 14px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 11px;
  color: #aeb1bf;
  background: rgba(255, 255, 255, 0.025);
  font-size: 0.82rem;
  line-height: 1.5;
`;

const ErrorMessage = styled(Message)`
  border-color: rgba(255, 125, 145, 0.18);
  color: #ffb8a8;
  background: rgba(255, 90, 110, 0.055);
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

const PlayButton = styled.button`
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 10px;
  color: #c9b9ff;
  background: transparent;
  cursor: pointer;

  &:hover:not(:disabled) {
    color: #ffffff;
    border-color: rgba(139, 92, 246, 0.34);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }
`;

const ExternalLink = styled.a`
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
  min-height: 38px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 10px;
  color: #aeb1bf;
  background: rgba(255, 255, 255, 0.025);
  font-size: 0.8rem;
  cursor: pointer;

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

const AlbumGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
  gap: 10px;
`;

const AlbumCard = styled.button`
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 1px solid rgba(177, 181, 216, 0.09);
  border-radius: 13px;
  color: inherit;
  background: rgba(16, 18, 29, 0.64);
  text-align: left;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    border-color: rgba(139, 92, 246, 0.38);
    outline: none;
  }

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
`;

function getImageUrl(images: { url: string }[] | undefined) {
  return images?.[0]?.url;
}

function formatDuration(milliseconds: number) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(totalSeconds / 60)}:${(totalSeconds % 60).toString().padStart(2, '0')}`;
}

function getPlayablePlaylistTracks(items: SpotifyPlaylistItem[]) {
  return items.flatMap(({ item }) => (
    item && item.type === 'track' && item.album && item.uri ? [item] : []
  ));
}

function getBrowseError(error: unknown, target: SpotifyBrowseTarget) {
  if (target.kind === 'playlist' && error instanceof SpotifyApiError && error.status === 403) {
    return 'Spotify no permitió consultar las canciones de esta playlist. La API limita este detalle a playlists propias o colaborativas; puedes abrirla en Spotify.';
  }

  return error instanceof Error ? error.message : 'No se pudo cargar el contenido de Spotify.';
}

export function SpotifyBrowsePanel({
  target,
  canPlay,
  onClose,
  onPlayTrack,
  onPlayContext,
  onSelectAlbum,
}: SpotifyBrowsePanelProps) {
  const [tracks, setTracks] = useState<SpotifyTrack[]>([]);
  const [albums, setAlbums] = useState<SpotifyAlbum[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBuildingQueue, setIsBuildingQueue] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const completeTrackList = useRef<SpotifyTrack[] | null>(null);
  const refreshFavoriteStatuses = useSpotifyStore((state) => state.refreshFavoriteStatuses);

  useEffect(() => {
    const currentRequestId = ++requestId.current;
    completeTrackList.current = null;
    setTracks([]);
    setAlbums([]);
    setNext(null);
    setError(null);
    setIsLoading(true);
    void refreshFavoriteStatuses([target.item.uri]);

    async function loadContent() {
      try {
        if (target.kind === 'playlist') {
          const page = await getPlaylistItems(target.item.id);
          if (currentRequestId === requestId.current) {
            setTracks(getPlayablePlaylistTracks(page.items));
            setNext(page.next);
          }
        } else if (target.kind === 'album') {
          const album = target.item;
          const page = await getAlbumTracks(album.id);
          if (currentRequestId === requestId.current) {
            setTracks(page.items.map((track: SpotifyAlbumTrack) => ({ ...track, album })));
            setNext(page.next);
          }
        } else {
          const page = await getArtistAlbums(target.item.id);
          if (currentRequestId === requestId.current) {
            setAlbums(page.items);
            setNext(page.next);
            void refreshFavoriteStatuses(page.items.map(({ uri }) => uri));
          }
        }
      } catch (loadError) {
        if (currentRequestId === requestId.current) {
          setError(getBrowseError(loadError, target));
        }
      } finally {
        if (currentRequestId === requestId.current) {
          setIsLoading(false);
        }
      }
    }

    void loadContent();
    return () => {
      requestId.current += 1;
    };
  }, [refreshFavoriteStatuses, target]);

  async function loadMore() {
    if (!next || isLoading) {
      return;
    }

    const currentRequestId = requestId.current;
    setIsLoading(true);
    setError(null);

    try {
      const path = getPathFromNext(next);

      if (target.kind === 'playlist') {
        const page = await getPlaylistItems(target.item.id, path);
        if (currentRequestId === requestId.current) {
          setTracks((currentTracks) => [...currentTracks, ...getPlayablePlaylistTracks(page.items)]);
          setNext(page.next);
        }
      } else if (target.kind === 'album') {
        const album = target.item;
        const page = await getAlbumTracks(album.id, path);
        if (currentRequestId === requestId.current) {
          setTracks((currentTracks) => [
            ...currentTracks,
            ...page.items.map((track: SpotifyAlbumTrack) => ({ ...track, album })),
          ]);
          setNext(page.next);
        }
      } else {
        const page = await getArtistAlbums(target.item.id, path);
        if (currentRequestId === requestId.current) {
          setAlbums((currentAlbums) => [...currentAlbums, ...page.items]);
          setNext(page.next);
        }
      }
    } catch (loadError) {
      if (currentRequestId === requestId.current) {
        setError(getBrowseError(loadError, target));
      }
    } finally {
      if (currentRequestId === requestId.current) {
        setIsLoading(false);
      }
    }
  }

  async function getCompleteTrackList() {
    if (target.kind === 'artist') {
      return [];
    }

    if (completeTrackList.current) {
      return completeTrackList.current;
    }

    let completeTracks = [...tracks];
    let nextPath = next;

    while (nextPath) {
      const path = getPathFromNext(nextPath);
      if (target.kind === 'playlist') {
        const page = await getPlaylistItems(target.item.id, path);
        completeTracks = [...completeTracks, ...getPlayablePlaylistTracks(page.items)];
        nextPath = page.next;
      } else {
        const page = await getAlbumTracks(target.item.id, path);
        completeTracks = [
          ...completeTracks,
          ...page.items.map((track: SpotifyAlbumTrack) => ({ ...track, album: target.item })),
        ];
        nextPath = page.next;
      }
    }

    completeTrackList.current = completeTracks;
    return completeTracks;
  }

  async function handlePlayTrack(track: SpotifyTrack, index: number) {
    setIsBuildingQueue(true);
    setError(null);
    try {
      const completeTracks = await getCompleteTrackList();
      onPlayTrack(track, completeTracks, index, target.item.uri);
    } catch (loadError) {
      setError(getBrowseError(loadError, target));
    } finally {
      setIsBuildingQueue(false);
    }
  }

  async function handlePlayContext() {
    setIsBuildingQueue(true);
    setError(null);
    try {
      onPlayContext(target.item.uri, await getCompleteTrackList());
    } catch (loadError) {
      setError(getBrowseError(loadError, target));
    } finally {
      setIsBuildingQueue(false);
    }
  }

  const title = target.item.name;
  const subtitle = target.kind === 'playlist'
    ? target.item.description || 'Playlist de Spotify'
    : target.kind === 'album'
      ? target.item.artists.map((artist) => artist.name).join(', ')
      : target.item.genres?.join(', ') || 'Artista de Spotify';

  return (
    <Panel aria-label={`Detalle de ${title}`}>
      <Header>
        <Artwork>
          {getImageUrl(target.item.images)
            ? <img src={getImageUrl(target.item.images)} alt="" />
            : target.kind === 'artist' ? <UserRound size={28} /> : <AlbumIcon size={28} />}
        </Artwork>
        <Info>
          <span>
            {target.kind === 'playlist'
              ? 'Playlist'
              : target.kind === 'album' ? 'Álbum' : 'Artista'}
          </span>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </Info>
        <Actions>
          <ActionButton type="button" onClick={onClose}>
            <ArrowLeft size={15} />
            Volver
          </ActionButton>
          <SpotifyFavoriteButton
            uri={target.item.uri}
            item={target.item}
            label={target.item.name}
          />
          <ActionButton
            type="button"
            disabled={!canPlay || isBuildingQueue}
            onClick={() => void handlePlayContext()}
          >
            {isBuildingQueue ? <Disc3 size={15} /> : <Play size={15} fill="currentColor" />}
            {isBuildingQueue ? 'Preparando cola…' : 'Reproducir'}
          </ActionButton>
          {target.kind === 'playlist' && (
            <ExternalLink
              href={target.item.external_urls.spotify}
              target="_blank"
              rel="noreferrer"
              aria-label={`Abrir ${target.item.name} en Spotify`}
            >
              <ExternalLinkIcon size={15} />
            </ExternalLink>
          )}
        </Actions>
      </Header>

      {error && <ErrorMessage role="alert">{error}</ErrorMessage>}
      {isLoading && tracks.length === 0 && albums.length === 0 && (
        <Message>Cargando contenido de Spotify…</Message>
      )}
      {tracks.length > 0 && (
        <ItemList>
          {tracks.map((track, index) => (
            <ListItem key={`${track.uri}-${index}`}>
              <ItemImage>
                {getImageUrl(track.album.images)
                  ? <img src={getImageUrl(track.album.images)} alt="" />
                  : <Disc3 size={19} />}
              </ItemImage>
              <ItemText>
                <strong title={track.name}>{track.name}</strong>
                <span>
                  {track.artists.map((artist) => artist.name).join(', ')}
                  {' · '}
                  {formatDuration(track.duration_ms)}
                </span>
              </ItemText>
              <SpotifyTrackLibraryActions track={track} />
              <PlayButton
                type="button"
                aria-label={`Reproducir ${track.name} en Spotify`}
                disabled={!canPlay || isBuildingQueue || track.is_playable === false}
                onClick={() => void handlePlayTrack(track, index)}
              >
                <Play size={16} fill="currentColor" />
              </PlayButton>
            </ListItem>
          ))}
        </ItemList>
      )}
      {target.kind === 'artist' && albums.length > 0 && (
        <AlbumGrid>
          {albums.map((album) => (
            <AlbumCard key={album.id} type="button" onClick={() => onSelectAlbum(album)}>
              {getImageUrl(album.images)
                ? <img src={getImageUrl(album.images)} alt="" />
                : <div><AlbumIcon size={28} /></div>}
              <strong title={album.name}>{album.name}</strong>
            </AlbumCard>
          ))}
        </AlbumGrid>
      )}
      {!isLoading && !error && tracks.length === 0 && albums.length === 0 && (
        <EmptyMessage>No hay canciones o álbumes disponibles para mostrar.</EmptyMessage>
      )}
      {next && (
        <LoadMoreButton type="button" disabled={isLoading} onClick={() => void loadMore()}>
          {isLoading ? 'Cargando…' : 'Cargar más'}
        </LoadMoreButton>
      )}
    </Panel>
  );
}
