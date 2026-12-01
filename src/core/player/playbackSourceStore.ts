import { create } from 'zustand';

export type PlaybackSource = 'local' | 'spotify';

interface PlaybackSourceState {
  activeSource: PlaybackSource | null;
}

type PausePlayback = () => void | Promise<void>;

const pauseActions = new Map<PlaybackSource, PausePlayback>();
let sourceTransition = Promise.resolve();

export const usePlaybackSourceStore = create<PlaybackSourceState>(() => ({
  activeSource: null,
}));

export function registerPlaybackSource(source: PlaybackSource, pause: PausePlayback) {
  pauseActions.set(source, pause);
}

export function startPlaybackSource(source: PlaybackSource, start: () => void | Promise<void>) {
  const transition = sourceTransition.then(async () => {
    const activeSource = usePlaybackSourceStore.getState().activeSource;

    if (activeSource && activeSource !== source) {
      await pauseActions.get(activeSource)?.();
    }

    usePlaybackSourceStore.setState({ activeSource: source });
    await start();
  });

  sourceTransition = transition.then(() => undefined, () => undefined);
  return transition;
}

export function clearPlaybackSource(source: PlaybackSource) {
  usePlaybackSourceStore.setState((state) => (
    state.activeSource === source ? { activeSource: null } : state
  ));
}
