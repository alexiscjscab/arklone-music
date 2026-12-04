import { useEffect, useRef } from 'react';

interface MediaSessionOptions {
  hasTrack: boolean;
  title: string | undefined;
  artist: string | undefined;
  album: string | undefined;
  artwork: string | null | undefined;
  isPlaying: boolean;
  position: number;
  duration: number;
  onPlay: () => void;
  onPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
}

export function useMediaSession({
  hasTrack,
  title,
  artist,
  album,
  artwork,
  isPlaying,
  position,
  duration,
  onPlay,
  onPause,
  onPrevious,
  onNext,
}: MediaSessionOptions) {
  const actionHandlers = useRef({ onPlay, onPause, onPrevious, onNext });
  actionHandlers.current = { onPlay, onPause, onPrevious, onNext };

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    const { mediaSession } = navigator;
    if (!hasTrack) {
      mediaSession.metadata = null;
      mediaSession.playbackState = 'none';
      mediaSession.setPositionState();
      return;
    }

    const actions = [
      ['play', () => actionHandlers.current.onPlay()],
      ['pause', () => actionHandlers.current.onPause()],
      ['previoustrack', () => actionHandlers.current.onPrevious()],
      ['nexttrack', () => actionHandlers.current.onNext()],
    ] as const;
    const registeredActions: MediaSessionAction[] = [];

    for (const [action, handler] of actions) {
      try {
        mediaSession.setActionHandler(action, handler);
        registeredActions.push(action);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'NotSupportedError')) {
          throw error;
        }
      }
    }

    return () => {
      for (const action of registeredActions) {
        mediaSession.setActionHandler(action, null);
      }
    };
  }, [hasTrack, title]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    if (!hasTrack || !title) {
      navigator.mediaSession.metadata = null;
      return;
    }

    if (typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist: artist ?? '',
        album: album ?? '',
        artwork: artwork ? [{ src: artwork }] : [],
      });
    }
  }, [album, artist, artwork, hasTrack, title]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = !hasTrack
      ? 'none'
      : isPlaying ? 'playing' : 'paused';
  }, [hasTrack, isPlaying]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    if (!hasTrack || !Number.isFinite(duration) || duration <= 0 || !Number.isFinite(position)) {
      navigator.mediaSession.setPositionState();
      return;
    }

    navigator.mediaSession.setPositionState({
      duration,
      position: Math.min(Math.max(position, 0), duration),
      playbackRate: 1,
    });
  }, [duration, hasTrack, position]);
}
