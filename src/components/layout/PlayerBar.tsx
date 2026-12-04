import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Captions,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  ListMusic,
  Pause,
  Play,
  Repeat2,
  Shuffle,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import styled, { keyframes } from 'styled-components';
import { usePlaybackSourceStore } from '../../core/player/playbackSourceStore';
import { useLocalLibraryStore } from '../../features/local-library/store/localLibraryStore';
import { useLocalPlayerStore } from '../../features/local-library/store/localPlayerStore';
import { LyricsPanel } from '../../features/spotify/components/LyricsPanel';
import { SpotifyFavoriteButton } from '../../features/spotify/components/SpotifyLibraryActions';
import { useSpotifyStore } from '../../features/spotify/store/spotifyStore';
import { useMediaSession } from '../../features/pwa/useMediaSession';

const Bar = styled.section`
  position: fixed;
  z-index: 30;
  right: 14px;
  bottom: 14px;
  left: 246px;
  height: 84px;
  display: grid;
  grid-template-columns: minmax(190px, 1fr) minmax(250px, 1.4fr) minmax(150px, 1fr);
  align-items: center;
  gap: 20px;
  padding: 12px 18px;
  border: 1px solid rgba(177, 181, 216, 0.12);
  border-radius: 18px;
  background: rgba(17, 19, 31, 0.94);
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.38);
  backdrop-filter: blur(20px);

  @media (max-width: 860px) {
    left: 88px;
    grid-template-columns: minmax(140px, 1fr) minmax(220px, 1.4fr);
  }

  @media (max-width: 600px) {
    right: 8px;
    bottom: 76px;
    left: 8px;
    height: 74px;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-rows: 1fr 4px;
    gap: 3px 10px;
    padding: 7px 10px;
  }
`;

const Track = styled.div`
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  grid-column: 1;
  grid-row: 1;
`;

const Cover = styled.div`
  width: 58px;
  height: 58px;
  flex: 0 0 auto;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 1px solid rgba(139, 92, 246, 0.22);
  border-radius: 12px;
  color: #d7ceff;
  background:
    linear-gradient(135deg, rgba(139, 92, 246, 0.78), transparent 58%),
    linear-gradient(315deg, #1cbaca 0%, #25243a 48%, #11131f 100%);
  box-shadow: 0 8px 30px rgba(76, 55, 160, 0.16);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  @media (max-width: 600px) {
    width: 42px;
    height: 42px;
    border-radius: 9px;
  }
`;

const TrackText = styled.div`
  min-width: 0;
  flex: 1;
`;

const visualizerPulse = keyframes`
  from {
    transform: scaleY(0.2);
  }

  to {
    transform: scaleY(1);
  }
`;

const VisualizerBar = styled.span<{ $level: number }>`
  width: 3px;
  height: 8px;
  border-radius: 999px;
  background: linear-gradient(180deg, #72e6e5, #9a7aff);
  opacity: ${({ $level }) => 0.4 + Math.min($level, 1) * 0.6};
  animation-name: ${visualizerPulse};
  animation-duration: ${({ $level }) => `${850 - Math.min($level, 1) * 450}ms`};
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
  transform: scaleY(${({ $level }) => Math.max($level, 0.2)});
  transform-origin: center;
`;

const Visualizer = styled.div`
  width: 30px;
  height: 30px;
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 3px;

  span {
    flex: 0 0 auto;
  }

  span:nth-child(1) {
    height: 8px;
    animation-duration: 650ms;
  }

  span:nth-child(2) {
    height: 14px;
    animation-duration: 480ms;
  }

  span:nth-child(3) {
    height: 20px;
    animation-duration: 720ms;
  }

  span:nth-child(4) {
    height: 12px;
    animation-duration: 540ms;
  }

  span:nth-child(5) {
    height: 7px;
    animation-duration: 610ms;
  }

  span:nth-child(2) {
    animation-delay: -180ms;
  }

  span:nth-child(3) {
    animation-delay: -320ms;
  }

  span:nth-child(4) {
    animation-delay: -100ms;
  }

  @media (max-width: 860px) {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    span:nth-child(1),
    span:nth-child(2),
    span:nth-child(3),
    span:nth-child(4),
    span:nth-child(5) {
      animation-duration: 1400ms;
    }
  }
`;

const TrackName = styled.p`
  overflow: hidden;
  margin: 0 0 3px;
  color: #eceef6;
  font-size: 0.86rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const TrackMeta = styled.p`
  overflow: hidden;
  margin: 0;
  color: #85899a;
  font-size: 0.76rem;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const SourceStatus = styled.span<{ $isActive: boolean }>`
  max-width: 100%;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  overflow: hidden;
  margin-top: 4px;
  color: #${({ $isActive }) => ($isActive ? 'aeb5c8' : '777b8d')};
  font-size: 0.64rem;
  text-overflow: ellipsis;
  white-space: nowrap;

  &::before {
    width: 6px;
    height: 6px;
    flex: 0 0 auto;
    border-radius: 50%;
    background: ${({ $isActive }) => ($isActive ? '#62d8bd' : '#777b8d')};
    content: '';
  }
`;

const Controls = styled.div`
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  grid-column: 2;
  grid-row: 1;
`;

const ControlRow = styled.div<{ $isSpotify: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;

  @media (max-width: 600px) {
    gap: 2px;

    ${({ $isSpotify }) => !$isSpotify && `
      > button:first-child,
      > button:last-child {
        display: none;
      }
    `}
  }
`;

const ControlButton = styled.button<{ $active?: boolean }>`
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  color: ${({ $active }) => ($active ? '#bdabff' : '#9ea2b3')};
  background: transparent;

  &:hover:not(:disabled),
  &:focus-visible {
    color: #ffffff;
  }

  &:disabled {
    cursor: default;
    opacity: 0.38;
  }
`;

const QueuePanel = styled.div`
  position: absolute;
  right: 12px;
  bottom: calc(100% + 10px);
  width: min(420px, calc(100vw - 32px));
  max-height: min(70vh, 520px);
  overflow: auto;
  padding: 14px;
  border: 1px solid rgba(177, 181, 216, 0.16);
  border-radius: 14px;
  background: rgba(17, 19, 31, 0.98);
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.48);
  backdrop-filter: blur(20px);
`;

const QueueSection = styled.section`
  & + & {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid rgba(177, 181, 216, 0.1);
  }

  h2 {
    margin: 0 0 8px;
    color: #a98aff;
    font-size: 0.75rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  p {
    margin: 0;
    padding: 5px 0;
    color: #aeb1bf;
    font-size: 0.8rem;
  }
`;

const QueueTrack = styled.div<{ $current?: boolean }>`
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 0;
  border-radius: 8px;
  background: ${({ $current }) => ($current ? 'rgba(139, 92, 246, 0.1)' : 'transparent')};

  strong,
  span {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  strong {
    color: #e5e6ef;
    font-size: 0.82rem;
    font-weight: 600;
  }

  span {
    margin-top: 3px;
    color: #85899a;
    font-size: 0.72rem;
  }

  &[draggable='true'] {
    cursor: grab;
  }
`;

const QueueTrackText = styled.div`
  min-width: 0;
  flex: 1;
  padding: 0 7px;
`;

const QueueReorderButton = styled.button`
  width: 34px;
  height: 34px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border: 0;
  border-radius: 7px;
  color: #b7a3ff;
  background: transparent;
  cursor: pointer;

  &:hover:not(:disabled),
  &:focus-visible {
    color: #ffffff;
    background: rgba(139, 92, 246, 0.16);
  }

  &:disabled {
    cursor: default;
    opacity: 0.35;
  }
`;

const QueueRemoveButton = styled(QueueReorderButton)`
  color: #ff9aa8;

  &:hover:not(:disabled),
  &:focus-visible {
    color: #ffffff;
    background: rgba(255, 90, 110, 0.12);
  }
`;

const QueueButton = styled(ControlButton)`
  flex: 0 0 auto;
`;

const LyricsButton = styled(QueueButton)`
  color: #a98aff;
`;

const PlayButton = styled(ControlButton)`
  width: 36px;
  height: 36px;
  color: #171222;
  background: #ddd5ff;

  &:hover:not(:disabled),
  &:focus-visible {
    color: #171222;
    background: #ffffff;
  }

  @media (max-width: 600px) {
    width: 34px;
    height: 34px;
  }
`;

const ProgressRow = styled.div`
  width: 100%;
  display: flex;
  align-items: center;
  gap: 9px;
  grid-column: 1;
  grid-row: 2;

  @media (min-width: 601px) {
    position: absolute;
    right: 0;
    bottom: 14px;
    left: 0;
    width: min(390px, 38%);
    margin: 0 auto;
  }

  @media (max-width: 600px) {
    grid-column: 1 / 3;
    grid-row: 2;
  }
`;

const TimeLabel = styled.span`
  color: #85899a;
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;

  @media (max-width: 600px) {
    display: none;
  }
`;

const Range = styled.input<{ $progress: number }>`
  width: 100%;
  height: 4px;
  margin: 0;
  appearance: none;
  border-radius: 999px;
  outline: 0;
  background: linear-gradient(
    90deg,
    #8261d7 0%,
    #55c5d4 ${({ $progress }) => $progress}%,
    #292b3b ${({ $progress }) => $progress}%,
    #292b3b 100%
  );
  cursor: pointer;

  &::-webkit-slider-thumb {
    width: 10px;
    height: 10px;
    appearance: none;
    border: 0;
    border-radius: 50%;
    background: #e4dcff;
    opacity: 0;
  }

  &:hover::-webkit-slider-thumb,
  &:focus-visible::-webkit-slider-thumb {
    opacity: 1;
  }

  &::-moz-range-thumb {
    width: 10px;
    height: 10px;
    border: 0;
    border-radius: 50%;
    background: #e4dcff;
  }

  &:disabled {
    cursor: default;
  }
`;

const Utilities = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 9px;
  color: #85899a;
  grid-column: 3;
  grid-row: 1;

  ${Range} {
    width: 92px;
  }

  @media (max-width: 860px) {
    display: none;
  }
`;

const VolumeButton = styled.button`
  width: 30px;
  height: 30px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  border: 0;
  border-radius: 7px;
  color: inherit;
  background: transparent;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    color: #ffffff;
    background: rgba(139, 92, 246, 0.16);
  }
`;

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) {
    return '0:00';
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
}

export function PlayerBar() {
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isLyricsOpen, setIsLyricsOpen] = useState(false);
  const lastNonZeroVolume = useRef({ local: 0.8, spotify: 0.8 });
  const activeSource = usePlaybackSourceStore((state) => state.activeSource);
  const currentTrackId = useLocalPlayerStore((state) => state.currentTrackId);
  const localTracks = useLocalLibraryStore((state) => state.tracks);
  const localTrack = useLocalLibraryStore((state) => (
    state.tracks.find(({ id }) => id === currentTrackId) ?? null
  ));
  const localCurrentTime = useLocalPlayerStore((state) => state.currentTime);
  const localDuration = useLocalPlayerStore((state) => state.duration);
  const localIsPlaying = useLocalPlayerStore((state) => state.isPlaying);
  const localVolume = useLocalPlayerStore((state) => state.volume);
  const localVisualizerLevels = useLocalPlayerStore((state) => state.visualizerLevels);
  const shuffle = useLocalPlayerStore((state) => state.shuffle);
  const repeatMode = useLocalPlayerStore((state) => state.repeatMode);
  const localError = useLocalPlayerStore((state) => state.error);
  const toggleLocalPlay = useLocalPlayerStore((state) => state.togglePlay);
  const playLocalNext = useLocalPlayerStore((state) => state.playNext);
  const playLocalPrevious = useLocalPlayerStore((state) => state.playPrevious);
  const seekLocal = useLocalPlayerStore((state) => state.seek);
  const setLocalVolume = useLocalPlayerStore((state) => state.setVolume);
  const toggleShuffle = useLocalPlayerStore((state) => state.toggleShuffle);
  const cycleRepeatMode = useLocalPlayerStore((state) => state.cycleRepeatMode);
  const spotifyPlaybackState = useSpotifyStore((state) => state.playbackState);
  const spotifyDeviceId = useSpotifyStore((state) => state.deviceId);
  const spotifyQueue = useSpotifyStore((state) => state.playbackQueue);
  const savedSpotifyTracks = useSpotifyStore((state) => state.savedTracks);
  const spotifyQueueIndex = useSpotifyStore((state) => state.playbackQueueIndex);
  const isReorderingQueue = useSpotifyStore((state) => state.isReorderingQueue);
  const reorderSpotifyQueue = useSpotifyStore((state) => state.reorderPlaybackQueue);
  const removeSpotifyQueueTrack = useSpotifyStore((state) => state.removeUpcomingTrack);
  const spotifyVolume = useSpotifyStore((state) => state.volume);
  const spotifyPlaybackError = useSpotifyStore((state) => state.playbackError);
  const toggleSpotifyPlayback = useSpotifyStore((state) => state.togglePlayback);
  const playSpotifyNext = useSpotifyStore((state) => state.playNext);
  const playSpotifyPrevious = useSpotifyStore((state) => state.playPrevious);
  const syncSpotifyPlaybackState = useSpotifyStore((state) => state.syncPlaybackState);
  const seekSpotify = useSpotifyStore((state) => state.seek);
  const setSpotifyVolume = useSpotifyStore((state) => state.setVolume);
  const spotifyTrack = spotifyPlaybackState?.track_window.current_track;
  const isSpotify = activeSource === 'spotify';
  const sourceLabel = activeSource === 'spotify'
    ? spotifyDeviceId ? 'Spotify · ARKLONE MUSIC (este navegador)' : 'Spotify · dispositivo desconectado'
    : activeSource === 'local'
      ? 'Música local · este dispositivo'
      : 'Sin fuente activa';
  const favoriteTrack = spotifyTrack
    ? spotifyQueue.find(({ uri }) => uri === spotifyTrack.uri)
      ?? savedSpotifyTracks.find(({ uri }) => uri === spotifyTrack.uri)
      ?? null
    : null;
  const lyricsTrack = isSpotify && spotifyTrack
    ? {
      id: spotifyTrack.uri,
      trackName: spotifyTrack.name,
      artistName: spotifyTrack.artists.map(({ name }) => name).join(', '),
      albumName: favoriteTrack?.album.name,
      durationSeconds: (spotifyPlaybackState?.duration ?? 0) / 1000,
    }
    : null;
  const [draggedQueueIndex, setDraggedQueueIndex] = useState<number | null>(null);
  const localTrackIndex = localTracks.findIndex(({ id }) => id === currentTrackId);
  const appQueue = spotifyQueue.map((track, index) => ({
    id: `${track.uri}-${index}`,
    name: track.name,
    artist: track.artists.map(({ name }) => name).join(', '),
    index,
    isCurrent: index === spotifyQueueIndex,
  }));
  const previousQueue = isSpotify && appQueue.length > 0
    ? appQueue.slice(0, spotifyQueueIndex)
    : isSpotify
      ? (spotifyPlaybackState?.track_window.previous_tracks ?? []).map((track) => ({
        id: track.uri,
        name: track.name,
        artist: track.artists.map(({ name }) => name).join(', '),
        index: null,
        isCurrent: false,
      }))
      : localTracks.slice(0, Math.max(localTrackIndex, 0)).map((track) => ({
      id: track.id,
      name: track.title,
      artist: track.artist,
      index: null,
      isCurrent: false,
    }));
  const nextQueue = isSpotify && appQueue.length > 0
    ? appQueue.slice(spotifyQueueIndex + 1)
    : isSpotify
      ? (spotifyPlaybackState?.track_window.next_tracks ?? []).map((track) => ({
        id: track.uri,
        name: track.name,
        artist: track.artists.map(({ name }) => name).join(', '),
        index: null,
        isCurrent: false,
      }))
      : localTracks.slice(Math.max(localTrackIndex + 1, 0)).map((track) => ({
      id: track.id,
      name: track.title,
      artist: track.artist,
      index: null,
      isCurrent: false,
    }));

  useEffect(() => {
    if (!isSpotify) {
      setIsLyricsOpen(false);
      return;
    }

    let isSyncing = false;
    const syncPlaybackState = () => {
      if (isSyncing) {
        return;
      }

      isSyncing = true;
      void syncSpotifyPlaybackState().finally(() => {
        isSyncing = false;
      });
    };

    syncPlaybackState();
    const intervalId = window.setInterval(syncPlaybackState, 500);

    return () => window.clearInterval(intervalId);
  }, [isSpotify, syncSpotifyPlaybackState]);

  const currentTrackName = isSpotify ? spotifyTrack?.name : localTrack?.title;
  const currentTrackArtist = isSpotify
    ? spotifyTrack?.artists.map(({ name }) => name).join(', ')
    : localTrack?.artist;
  const currentTrackArtwork = isSpotify
    ? spotifyTrack?.album.images[0]?.url
    : localTrack?.artwork;
  const hasTrack = isSpotify ? Boolean(spotifyTrack) : Boolean(localTrack);
  const currentTime = isSpotify
    ? (spotifyPlaybackState?.position ?? 0) / 1000
    : localCurrentTime;
  const duration = isSpotify
    ? (spotifyPlaybackState?.duration ?? 0) / 1000
    : localDuration;
  const isPlaying = isSpotify
    ? Boolean(spotifyPlaybackState && !spotifyPlaybackState.paused)
    : localIsPlaying;
  const volume = isSpotify ? spotifyVolume : localVolume;
  const error = isSpotify ? spotifyPlaybackError : localError;
  const progress = duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0;

  useEffect(() => {
    if (volume > 0) {
      lastNonZeroVolume.current[isSpotify ? 'spotify' : 'local'] = volume;
    }
  }, [isSpotify, volume]);

  function togglePlayback() {
    if (isSpotify) {
      void toggleSpotifyPlayback();
    } else {
      void toggleLocalPlay();
    }
  }

  function playNext() {
    if (isSpotify) {
      void playSpotifyNext();
    } else {
      void playLocalNext();
    }
  }

  function playPrevious() {
    if (isSpotify) {
      void playSpotifyPrevious();
    } else {
      void playLocalPrevious();
    }
  }

  function seek(time: number) {
    if (isSpotify) {
      void seekSpotify(time);
    } else {
      seekLocal(time);
    }
  }

  function setVolume(value: number) {
    if (value > 0) {
      lastNonZeroVolume.current[isSpotify ? 'spotify' : 'local'] = value;
    }

    if (isSpotify) {
      void setSpotifyVolume(value);
    } else {
      setLocalVolume(value);
    }
  }

  function toggleMute() {
    const source = isSpotify ? 'spotify' : 'local';
    setVolume(volume === 0 ? lastNonZeroVolume.current[source] : 0);
  }

  useMediaSession({
    hasTrack,
    title: currentTrackName,
    artist: currentTrackArtist,
    album: isSpotify ? favoriteTrack?.album.name : localTrack?.album ?? undefined,
    artwork: currentTrackArtwork,
    isPlaying,
    position: currentTime,
    duration,
    onPlay: () => {
      if (!isPlaying) togglePlayback();
    },
    onPause: () => {
      if (isPlaying) togglePlayback();
    },
    onPrevious: playPrevious,
    onNext: playNext,
  });

  return (
    <Bar aria-label="Reproductor">
      <Track>
        <Cover>
          {currentTrackArtwork
            ? <img src={currentTrackArtwork} alt={`Portada de ${currentTrackName}`} />
            : <Play size={18} aria-hidden="true" />}
        </Cover>
        <TrackText>
          <TrackName>{currentTrackName ?? 'Nada reproduciéndose'}</TrackName>
          <TrackMeta role={error ? 'alert' : undefined}>
            {error || (hasTrack
              ? currentTrackArtist
              : 'Selecciona una canción')}
          </TrackMeta>
          <SourceStatus
            $isActive={activeSource !== null}
            aria-label={`Fuente activa: ${sourceLabel}`}
            title={sourceLabel}
          >
            {sourceLabel}
          </SourceStatus>
        </TrackText>
        {hasTrack && (
          <Visualizer aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <VisualizerBar
                key={index}
                $level={isSpotify ? 0.6 : Math.max(localVisualizerLevels[index] ?? 0, 0.12)}
              />
            ))}
          </Visualizer>
        )}
      </Track>

      <Controls>
        <ControlRow $isSpotify={isSpotify}>
          {!isSpotify && (
            <ControlButton
              type="button"
              aria-label="Aleatorio"
              aria-pressed={shuffle}
              $active={shuffle}
              onClick={toggleShuffle}
            >
              <Shuffle size={15} />
            </ControlButton>
          )}
          <ControlButton
            type="button"
            aria-label="Anterior"
            disabled={!hasTrack}
            onClick={playPrevious}
          >
            <ChevronLeft size={20} />
          </ControlButton>
          <PlayButton
            type="button"
            aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
            disabled={isSpotify && !hasTrack}
            onClick={togglePlayback}
          >
            {isPlaying
              ? <Pause size={16} fill="currentColor" />
              : <Play size={16} fill="currentColor" />}
          </PlayButton>
          <ControlButton
            type="button"
            aria-label="Siguiente"
            disabled={!hasTrack}
            onClick={playNext}
          >
            <ChevronRight size={20} />
          </ControlButton>
          {isSpotify && favoriteTrack && (
            <SpotifyFavoriteButton
              uri={favoriteTrack.uri}
              item={favoriteTrack}
              label={favoriteTrack.name}
            />
          )}
          {!isSpotify && (
            <ControlButton
              type="button"
              aria-label={`Repetición: ${repeatMode === 'off' ? 'desactivada' : repeatMode === 'all' ? 'lista' : 'canción'}`}
              aria-pressed={repeatMode !== 'off'}
              $active={repeatMode !== 'off'}
              onClick={cycleRepeatMode}
            >
              <Repeat2 size={15} />
            </ControlButton>
          )}
        </ControlRow>
        {isSpotify && spotifyTrack && (
          <LyricsButton
            type="button"
            aria-label="Ver letra de la canción"
            aria-expanded={isLyricsOpen}
            aria-controls="playback-lyrics"
            $active={isLyricsOpen}
            onClick={() => {
              setIsLyricsOpen((isOpen) => !isOpen);
              setIsQueueOpen(false);
            }}
          >
            <Captions size={17} aria-hidden="true" />
          </LyricsButton>
        )}
        <QueueButton
          type="button"
          aria-label="Cola de reproducción"
          aria-expanded={isQueueOpen}
          aria-controls="playback-queue"
          $active={isQueueOpen}
          onClick={() => {
            setIsQueueOpen((isOpen) => !isOpen);
            setIsLyricsOpen(false);
          }}
        >
          <ListMusic size={17} />
        </QueueButton>
      </Controls>

      <ProgressRow>
        <TimeLabel>{formatTime(currentTime)}</TimeLabel>
        <Range
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(currentTime, duration)}
          $progress={progress}
          aria-label="Progreso de reproducción"
          disabled={!hasTrack || duration <= 0}
          onChange={(event) => seek(Number(event.currentTarget.value))}
        />
        <TimeLabel>{formatTime(duration)}</TimeLabel>
      </ProgressRow>

      <Utilities>
        <VolumeButton
          type="button"
          aria-label={volume === 0 ? 'Activar sonido' : 'Silenciar'}
          aria-pressed={volume === 0}
          onClick={toggleMute}
        >
          {volume === 0
            ? <VolumeX size={17} aria-hidden="true" />
            : <Volume2 size={17} aria-hidden="true" />}
        </VolumeButton>
        <Range
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          $progress={volume * 100}
          aria-label="Volumen"
          onChange={(event) => setVolume(Number(event.currentTarget.value))}
        />
      </Utilities>
      {isQueueOpen && (
        <QueuePanel id="playback-queue" aria-label="Cola de reproducción">
          {isSpotify && appQueue.length > 0 ? (
            <QueueSection>
              <h2>Lista completa</h2>
              <p>Arrastra las canciones pendientes o usa las flechas para reordenarlas.</p>
              {appQueue.map((track) => {
                const index = track.index;
                const canMove = index > spotifyQueueIndex;
                return (
                  <QueueTrack
                    key={track.id}
                    $current={track.isCurrent}
                    draggable={canMove && !isReorderingQueue}
                    onDragStart={(event) => {
                      setDraggedQueueIndex(index);
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', String(index));
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      const sourceIndex = draggedQueueIndex
                        ?? Number(event.dataTransfer.getData('text/plain'));
                      if (Number.isInteger(sourceIndex)) {
                        void reorderSpotifyQueue(sourceIndex, index);
                      }
                      setDraggedQueueIndex(null);
                    }}
                    onDragEnd={() => setDraggedQueueIndex(null)}
                  >
                    {canMove && <GripVertical size={16} aria-hidden="true" />}
                    <QueueTrackText>
                      <strong>{track.name}</strong>
                      <span>
                        {track.artist}
                        {' · '}
                        {track.isCurrent
                          ? 'Reproduciendo ahora'
                          : index < spotifyQueueIndex ? 'Anterior' : 'Siguiente'}
                      </span>
                    </QueueTrackText>
                    {canMove && (
                      <>
                        <QueueReorderButton
                          type="button"
                          aria-label={`Mover ${track.name} arriba`}
                          disabled={isReorderingQueue || index === spotifyQueueIndex + 1}
                          onClick={() => void reorderSpotifyQueue(index, index - 1)}
                        >
                          <ArrowUp size={15} />
                        </QueueReorderButton>
                        <QueueReorderButton
                          type="button"
                          aria-label={`Mover ${track.name} abajo`}
                          disabled={isReorderingQueue || index === appQueue.length - 1}
                          onClick={() => void reorderSpotifyQueue(index, index + 1)}
                        >
                          <ArrowDown size={15} />
                        </QueueReorderButton>
                        <QueueRemoveButton
                          type="button"
                          aria-label={`Quitar ${track.name} de la cola`}
                          disabled={isReorderingQueue}
                          onClick={() => void removeSpotifyQueueTrack(index)}
                        >
                          <Trash2 size={15} />
                        </QueueRemoveButton>
                      </>
                    )}
                  </QueueTrack>
                );
              })}
            </QueueSection>
          ) : (
            <>
              <QueueSection>
                <h2>Anteriores</h2>
                {previousQueue.length > 0
                  ? previousQueue.map((track) => (
                    <QueueTrack key={track.id}>
                      <QueueTrackText>
                        <strong>{track.name}</strong>
                        <span>{track.artist}</span>
                      </QueueTrackText>
                    </QueueTrack>
                  ))
                  : <p>No hay canciones anteriores.</p>}
              </QueueSection>
              <QueueSection>
                <h2>Reproduciendo ahora</h2>
                {spotifyTrack
                  ? <QueueTrack $current>
                    <QueueTrackText>
                      <strong>{spotifyTrack.name}</strong>
                      <span>{spotifyTrack.artists.map(({ name }) => name).join(', ')}</span>
                    </QueueTrackText>
                  </QueueTrack>
                  : <p>No hay ninguna canción en reproducción.</p>}
              </QueueSection>
              <QueueSection>
                <h2>Siguientes</h2>
                {nextQueue.length > 0
                  ? nextQueue.map((track) => (
                    <QueueTrack key={track.id}>
                      <QueueTrackText>
                        <strong>{track.name}</strong>
                        <span>{track.artist}</span>
                      </QueueTrackText>
                    </QueueTrack>
                  ))
                  : <p>No hay canciones siguientes.</p>}
              </QueueSection>
            </>
          )}
        </QueuePanel>
      )}
      {isSpotify && (
        <LyricsPanel
          isOpen={isLyricsOpen}
          track={lyricsTrack}
          currentTime={currentTime}
          onClose={() => setIsLyricsOpen(false)}
        />
      )}
    </Bar>
  );
}
