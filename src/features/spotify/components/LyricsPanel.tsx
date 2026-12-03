import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { getLyrics } from '../services/lyricsApi';
import type { LyricsRecord, LyricsRequest } from '../services/lyricsApi';
import {
  Attribution,
  CloseButton,
  Content,
  Header,
  LyricsLine,
  LyricsLines,
  Panel,
  PlainLyrics,
  RetryButton,
  Status,
} from './LyricsPanel.styles';

interface LyricsTrack extends LyricsRequest {
  id: string;
}

interface LyricsPanelProps {
  isOpen: boolean;
  track: LyricsTrack | null;
  currentTime: number;
  onClose: () => void;
}

interface TimedLine {
  timestamp: number;
  text: string;
}

type LyricsStatus = 'idle' | 'loading' | 'found' | 'missing' | 'error';

function parseSyncedLyrics(value: string): TimedLine[] {
  const lines: TimedLine[] = [];

  for (const rawLine of value.split(/\r?\n/)) {
    const timestamps = [...rawLine.matchAll(/\[(\d+):(\d{2})(?:\.(\d{1,3}))?\]/g)];
    if (timestamps.length === 0) {
      continue;
    }

    const text = rawLine.replace(/\[\d+:\d{2}(?:\.\d{1,3})?\]/g, '').trim();
    for (const timestamp of timestamps) {
      const minutes = Number(timestamp[1]);
      const seconds = Number(timestamp[2]);
      const fraction = timestamp[3] ?? '';
      const fractionalSeconds = fraction ? Number(`0.${fraction}`) : 0;
      if (text) {
        lines.push({
          timestamp: minutes * 60 + seconds + fractionalSeconds,
          text,
        });
      }
    }
  }

  return lines.sort((first, second) => first.timestamp - second.timestamp);
}

function getCacheKey(track: LyricsTrack) {
  return [
    track.id,
    track.trackName,
    track.artistName,
    track.albumName ?? '',
    track.durationSeconds ?? '',
  ].join('|');
}

export function LyricsPanel({ isOpen, track, currentTime, onClose }: LyricsPanelProps) {
  const [record, setRecord] = useState<LyricsRecord | null>(null);
  const [status, setStatus] = useState<LyricsStatus>('idle');
  const [loadedCacheKey, setLoadedCacheKey] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const recordCache = useRef(new Map<string, LyricsRecord | null>());
  const activeLineRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!isOpen || !track) {
      return;
    }

    const cacheKey = getCacheKey(track);
    const controller = new AbortController();

    if (recordCache.current.has(cacheKey)) {
      const cachedRecord = recordCache.current.get(cacheKey) ?? null;
      setRecord(cachedRecord);
      setStatus(cachedRecord ? 'found' : 'missing');
      setLoadedCacheKey(cacheKey);
      setErrorMessage('');
      return () => controller.abort();
    }

    setStatus('loading');
    setRecord(null);
    setErrorMessage('');

    void getLyrics(track, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) {
          return;
        }

        recordCache.current.set(cacheKey, result);
        setRecord(result);
        setStatus(result ? 'found' : 'missing');
        setLoadedCacheKey(cacheKey);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'No se pudieron cargar las letras. Intenta de nuevo.',
        );
        setStatus('error');
        setLoadedCacheKey(cacheKey);
      });

    return () => controller.abort();
  }, [
    isOpen,
    track?.id,
    track?.trackName,
    track?.artistName,
    track?.albumName,
    track?.durationSeconds,
    retryCount,
  ]);

  const currentCacheKey = track ? getCacheKey(track) : '';
  const hasCurrentResult = loadedCacheKey === currentCacheKey;
  const visibleStatus = hasCurrentResult
    ? status
    : isOpen && track
      ? 'loading'
      : 'idle';
  const visibleRecord = hasCurrentResult ? record : null;
  const timedLines = visibleRecord?.syncedLyrics
    ? parseSyncedLyrics(visibleRecord.syncedLyrics)
    : [];
  let activeLineIndex = -1;
  for (let index = 0; index < timedLines.length; index += 1) {
    if (timedLines[index].timestamp <= currentTime) {
      activeLineIndex = index;
    } else {
      break;
    }
  }

  useEffect(() => {
    activeLineRef.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, [activeLineIndex]);

  if (!isOpen || !track) {
    return null;
  }

  return (
    <Panel id="playback-lyrics" aria-label="Letra de la canción">
      <Header>
        <div>
          <h2>{track.trackName}</h2>
          <p>{track.artistName}</p>
        </div>
        <CloseButton type="button" aria-label="Cerrar letras" onClick={onClose}>
          <X size={17} aria-hidden="true" />
        </CloseButton>
      </Header>
      <Content>
        {visibleStatus === 'loading' && <Status role="status">Buscando letras…</Status>}
        {visibleStatus === 'missing' && (
          <Status role="status">
            No encontramos letras para esta canción.
            <RetryButton
              type="button"
              onClick={() => {
                recordCache.current.delete(getCacheKey(track));
                setLoadedCacheKey('');
                setStatus('loading');
                setRetryCount((current) => current + 1);
              }}
            >
              Buscar de nuevo
            </RetryButton>
          </Status>
        )}
        {visibleStatus === 'error' && (
          <Status role="alert">
            {errorMessage}
            <RetryButton
              type="button"
              onClick={() => {
                setLoadedCacheKey('');
                setStatus('loading');
                setRetryCount((current) => current + 1);
              }}
            >
              Intentar de nuevo
            </RetryButton>
          </Status>
        )}
        {visibleStatus === 'found' && visibleRecord?.instrumental && (
          <Status role="status">Esta canción está marcada como instrumental.</Status>
        )}
        {visibleStatus === 'found' && visibleRecord && !visibleRecord.instrumental && timedLines.length > 0 && (
          <LyricsLines>
            {timedLines.map((line, index) => (
              <LyricsLine
                key={`${line.timestamp}-${index}`}
                ref={index === activeLineIndex ? activeLineRef : null}
                aria-current={index === activeLineIndex ? 'true' : undefined}
                $active={index === activeLineIndex}
              >
                {line.text || '\u00a0'}
              </LyricsLine>
            ))}
          </LyricsLines>
        )}
        {visibleStatus === 'found' && visibleRecord && !visibleRecord.instrumental && timedLines.length === 0 && (
          visibleRecord.plainLyrics
            ? <PlainLyrics>{visibleRecord.plainLyrics}</PlainLyrics>
            : <Status role="status">Esta canción no tiene letras disponibles.</Status>
        )}
        {visibleStatus === 'found' && (
          <Attribution href="https://lrclib.net" target="_blank" rel="noreferrer">
            Letras proporcionadas por LRCLIB
          </Attribution>
        )}
      </Content>
    </Panel>
  );
}
