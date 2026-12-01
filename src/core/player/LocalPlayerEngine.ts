import type { IPlayerEngine } from './IPlayerEngine';

export interface LocalPlayerSnapshot {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  volume: number;
  hasError: boolean;
  visualizerLevels: number[];
}

type SnapshotListener = (snapshot: LocalPlayerSnapshot) => void;
type EndedListener = () => void;

export class LocalPlayerEngine implements IPlayerEngine {
  private readonly audio = new Audio();
  private readonly snapshotListeners = new Set<SnapshotListener>();
  private readonly endedListeners = new Set<EndedListener>();
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private frequencyData: Uint8Array<ArrayBuffer> | null = null;
  private visualizerTimer: number | null = null;
  private visualizerInitializationAttempted = false;
  private hasError = false;

  constructor() {
    this.audio.preload = 'metadata';
    this.audio.volume = 0.8;

    for (const eventName of ['timeupdate', 'durationchange', 'loadedmetadata', 'volumechange']) {
      this.audio.addEventListener(eventName, this.emitSnapshot);
    }

    this.audio.addEventListener('play', this.startVisualizer);
    this.audio.addEventListener('pause', this.stopVisualizer);
    this.audio.addEventListener('error', this.handleAudioError);
    this.audio.addEventListener('ended', this.handleEnded);
  }

  getSnapshot(): LocalPlayerSnapshot {
    return {
      currentTime: this.audio.currentTime || 0,
      duration: Number.isFinite(this.audio.duration) ? this.audio.duration : 0,
      isPlaying: !this.audio.paused && !this.audio.ended,
      volume: this.audio.volume,
      hasError: this.hasError,
      visualizerLevels: this.getVisualizerLevels(),
    };
  }

  subscribe(listener: SnapshotListener) {
    this.snapshotListeners.add(listener);
    listener(this.getSnapshot());
    return () => this.snapshotListeners.delete(listener);
  }

  onEnded(listener: EndedListener) {
    this.endedListeners.add(listener);
    return () => this.endedListeners.delete(listener);
  }

  load(source: string, loop: boolean) {
    this.audio.pause();
    this.hasError = false;
    this.audio.loop = loop;
    this.audio.src = source;
    this.audio.load();
    this.emitSnapshot();
  }

  async play() {
    this.hasError = false;
    this.initializeVisualizer();

    if (this.audioContext?.state === 'suspended') {
      try {
        await this.audioContext.resume();
      } catch (error) {
        console.error('No se pudo reactivar el visualizador de audio local.', error);
      }
    }

    try {
      await this.audio.play();
    } catch (error) {
      this.hasError = true;
      this.emitSnapshot();
      throw error;
    }
  }

  pause() {
    this.audio.pause();
  }

  stop() {
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    this.hasError = false;
    this.emitSnapshot();
  }

  seek(time: number) {
    if (!Number.isFinite(time)) {
      return;
    }

    const upperBound = Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
    this.audio.currentTime = Math.min(Math.max(time, 0), upperBound);
  }

  setVolume(volume: number) {
    if (!Number.isFinite(volume)) {
      return;
    }

    this.audio.volume = Math.min(Math.max(volume, 0), 1);
  }

  setLoop(loop: boolean) {
    this.audio.loop = loop;
  }

  private readonly emitSnapshot = () => {
    const snapshot = this.getSnapshot();

    for (const listener of this.snapshotListeners) {
      listener(snapshot);
    }
  };

  private initializeVisualizer() {
    if (this.visualizerInitializationAttempted) {
      return;
    }

    this.visualizerInitializationAttempted = true;

    if (typeof window === 'undefined' || !window.AudioContext) {
      return;
    }

    try {
      const audioContext = new window.AudioContext();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.78;

      const source = audioContext.createMediaElementSource(this.audio);
      source.connect(analyser);
      analyser.connect(audioContext.destination);

      this.audioContext = audioContext;
      this.analyser = analyser;
      this.frequencyData = new Uint8Array(analyser.frequencyBinCount);
    } catch (error) {
      console.error('No se pudo inicializar el visualizador de audio local.', error);
    }
  }

  private getVisualizerLevels() {
    const analyser = this.analyser;
    const frequencyData = this.frequencyData;

    if (!analyser || !frequencyData || this.audio.paused) {
      return [0, 0, 0, 0, 0];
    }

    analyser.getByteFrequencyData(frequencyData);

    return Array.from({ length: 5 }, (_, index) => {
      const start = Math.floor(index * frequencyData.length / 5);
      const end = Math.floor((index + 1) * frequencyData.length / 5);
      let total = 0;

      for (let bin = start; bin < end; bin += 1) {
        total += frequencyData[bin];
      }

      const average = total / Math.max(end - start, 1);
      return average / 255;
    });
  }

  private readonly startVisualizer = () => {
    if (!this.analyser || this.visualizerTimer !== null) {
      this.emitSnapshot();
      return;
    }

    this.visualizerTimer = window.setInterval(this.emitSnapshot, 50);
    this.emitSnapshot();
  };

  private readonly stopVisualizer = () => {
    if (this.visualizerTimer !== null) {
      window.clearInterval(this.visualizerTimer);
      this.visualizerTimer = null;
    }

    this.emitSnapshot();
  };

  private readonly handleAudioError = () => {
    this.hasError = true;
    this.emitSnapshot();
  };

  private readonly handleEnded = () => {
    this.emitSnapshot();

    for (const listener of this.endedListeners) {
      listener();
    }
  };
}
