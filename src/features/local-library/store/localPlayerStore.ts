import { create } from 'zustand';
import {
  clearPlaybackSource,
  registerPlaybackSource,
  startPlaybackSource,
} from '../../../core/player/playbackSourceStore';
import { LocalPlayerEngine } from '../../../core/player/LocalPlayerEngine';
import { useLocalLibraryStore } from './localLibraryStore';

export type RepeatMode = 'off' | 'all' | 'one';

interface LocalPlayerState {
  currentTrackId: string | null;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  volume: number;
  visualizerLevels: number[];
  shuffle: boolean;
  repeatMode: RepeatMode;
  error: string | null;
  playTrack: (trackId: string) => Promise<void>;
  togglePlay: () => Promise<void>;
  togglePause: () => void;
  playNext: (ended?: boolean) => Promise<void>;
  playPrevious: () => Promise<void>;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  stop: () => void;
  clearError: () => void;
}

const engine = new LocalPlayerEngine();
const playbackErrorMessage = 'No se pudo reproducir este archivo. Comprueba que el formato sea compatible.';

registerPlaybackSource('local', () => engine.pause());

export const useLocalPlayerStore = create<LocalPlayerState>((set, get) => ({
  currentTrackId: null,
  currentTime: 0,
  duration: 0,
  isPlaying: false,
  volume: 0.8,
  visualizerLevels: [0, 0, 0, 0, 0],
  shuffle: false,
  repeatMode: 'off',
  error: null,
  playTrack: async (trackId) => {
    const track = useLocalLibraryStore.getState().tracks.find(({ id }) => id === trackId);

    if (!track) {
      set({ error: 'Esta canción ya no está disponible en la biblioteca.' });
      return;
    }

    try {
      await startPlaybackSource('local', async () => {
        set({
          currentTrackId: track.id,
          currentTime: 0,
          duration: 0,
          error: null,
        });
        engine.load(track.objectUrl, get().repeatMode === 'one');

        try {
          await engine.play();
        } catch (error) {
          console.error(`Falló la reproducción de "${track.file.name}".`, error);
          set({ isPlaying: false, error: playbackErrorMessage });
        }
      });
    } catch (error) {
      console.error('No se pudo pausar la otra fuente de reproducción.', error);
      set({ error: 'No se pudo detener la otra fuente de reproducción.' });
    }
  },
  togglePlay: async () => {
    const state = get();

    if (!state.currentTrackId) {
      const firstTrack = useLocalLibraryStore.getState().tracks[0];

      if (firstTrack) {
        await state.playTrack(firstTrack.id);
      } else {
        set({ error: 'Importa una canción local para empezar a escuchar.' });
      }

      return;
    }

    if (state.isPlaying) {
      engine.pause();
      return;
    }

    set({ error: null });

    try {
      await startPlaybackSource('local', () => engine.play());
    } catch (error) {
      console.error('No se pudo reanudar la canción local.', error);
      set({ isPlaying: false, error: playbackErrorMessage });
    }
  },
  togglePause: () => {
    if (get().isPlaying) {
      engine.pause();
    } else {
      void get().togglePlay();
    }
  },
  playNext: async (ended = false) => {
    const { tracks } = useLocalLibraryStore.getState();
    const state = get();

    if (tracks.length === 0) {
      engine.stop();
      clearPlaybackSource('local');
      set({ currentTrackId: null, currentTime: 0, duration: 0, isPlaying: false });
      return;
    }

    const currentIndex = tracks.findIndex(({ id }) => id === state.currentTrackId);
    let nextIndex = currentIndex + 1;

    if (state.shuffle && tracks.length > 1) {
      nextIndex = Math.floor(Math.random() * (tracks.length - 1));
      if (nextIndex >= currentIndex) {
        nextIndex += 1;
      }
    } else if (nextIndex >= tracks.length) {
      if (state.repeatMode === 'all') {
        nextIndex = 0;
      } else if (ended) {
        engine.stop();
        clearPlaybackSource('local');
        set({ currentTrackId: null, currentTime: 0, duration: 0, isPlaying: false });
        return;
      } else {
        return;
      }
    }

    await get().playTrack(tracks[nextIndex].id);
  },
  playPrevious: async () => {
    const { tracks } = useLocalLibraryStore.getState();
    const state = get();

    if (state.currentTrackId && state.currentTime > 3) {
      engine.seek(0);
      return;
    }

    if (tracks.length === 0) {
      return;
    }

    const currentIndex = tracks.findIndex(({ id }) => id === state.currentTrackId);
    const previousIndex = currentIndex <= 0 ? tracks.length - 1 : currentIndex - 1;
    await get().playTrack(tracks[previousIndex].id);
  },
  seek: (time) => engine.seek(time),
  setVolume: (volume) => engine.setVolume(volume),
  toggleShuffle: () => set((state) => ({ shuffle: !state.shuffle })),
  cycleRepeatMode: () => {
    const modes: RepeatMode[] = ['off', 'all', 'one'];
    const currentMode = get().repeatMode;
    const nextMode = modes[(modes.indexOf(currentMode) + 1) % modes.length];

    set({ repeatMode: nextMode });
    engine.setLoop(nextMode === 'one');
  },
  stop: () => {
    engine.stop();
    clearPlaybackSource('local');
    set({ currentTrackId: null, currentTime: 0, duration: 0, isPlaying: false, error: null });
  },
  clearError: () => set({ error: null }),
}));

engine.subscribe((snapshot) => {
  useLocalPlayerStore.setState((state) => ({
    currentTime: snapshot.currentTime,
    duration: snapshot.duration,
    isPlaying: snapshot.isPlaying,
    volume: snapshot.volume,
    visualizerLevels: snapshot.visualizerLevels,
    error: snapshot.hasError ? playbackErrorMessage : state.error,
  }));
});

engine.onEnded(() => {
  void useLocalPlayerStore.getState().playNext(true);
});
