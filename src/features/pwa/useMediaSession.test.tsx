import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMediaSession } from './useMediaSession';

describe('useMediaSession', () => {
  const originalDescriptor = Object.getOwnPropertyDescriptor(navigator, 'mediaSession');

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    if (originalDescriptor) {
      Object.defineProperty(navigator, 'mediaSession', originalDescriptor);
    } else {
      Reflect.deleteProperty(navigator, 'mediaSession');
    }
  });

  it('publishes the track and wires system playback actions', () => {
    const handlers = new Map<string, () => void>();
    const mediaSession = {
      metadata: null as object | null,
      playbackState: 'none',
      setActionHandler: vi.fn((action: string, handler: unknown) => {
        if (typeof handler === 'function') {
          handlers.set(action, handler as () => void);
        }
      }),
      setPositionState: vi.fn(),
    };
    Object.defineProperty(navigator, 'mediaSession', {
      configurable: true,
      value: mediaSession,
    });
    vi.stubGlobal('MediaMetadata', class {
      constructor(init: MediaMetadataInit) {
        Object.assign(this, init);
      }
    });

    const onPlay = vi.fn();
    const onPause = vi.fn();
    const onPrevious = vi.fn();
    const onNext = vi.fn();

    renderHook(() => useMediaSession({
      hasTrack: true,
      title: 'Canción actual',
      artist: 'Artista',
      album: 'Álbum',
      artwork: '/artwork.png',
      isPlaying: true,
      position: 15,
      duration: 180,
      onPlay,
      onPause,
      onPrevious,
      onNext,
    }));

    expect(mediaSession.metadata).toMatchObject({
      title: 'Canción actual',
      artist: 'Artista',
      album: 'Álbum',
    });
    expect(mediaSession.playbackState).toBe('playing');
    expect(mediaSession.setPositionState).toHaveBeenCalledWith({
      duration: 180,
      position: 15,
      playbackRate: 1,
    });

    act(() => {
      handlers.get('play')?.();
      handlers.get('pause')?.();
      handlers.get('previoustrack')?.();
      handlers.get('nexttrack')?.();
    });

    expect(onPlay).toHaveBeenCalledOnce();
    expect(onPause).toHaveBeenCalledOnce();
    expect(onPrevious).toHaveBeenCalledOnce();
    expect(onNext).toHaveBeenCalledOnce();
  });
});
