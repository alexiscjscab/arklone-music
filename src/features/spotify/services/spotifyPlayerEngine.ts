import { spotifyAuthService } from './spotifyAuthService';
import type { IPlayerEngine } from '../../../core/player/IPlayerEngine';
import type { SpotifyPlaybackState } from '../types';
import type { SpotifySdkPlayer } from '../types/spotify-web-playback';

const SDK_URL = 'https://sdk.scdn.co/spotify-player.js';
let sdkReadyPromise: Promise<void> | null = null;

interface SpotifyPlayerHandlers {
  onReady: (deviceId: string) => void;
  onStateChange: (state: SpotifyPlaybackState | null) => void;
  onError: (message: string) => void;
}

function loadSpotifySdk() {
  if (window.Spotify) {
    return Promise.resolve();
  }

  if (sdkReadyPromise) {
    return sdkReadyPromise;
  }

  const readyPromise = new Promise<void>((resolve, reject) => {
    const previousHandler = window.onSpotifyWebPlaybackSDKReady;
    window.onSpotifyWebPlaybackSDKReady = () => {
      previousHandler?.();
      resolve();
    };

    const script = document.createElement('script');
    script.src = SDK_URL;
    script.async = true;
    script.onerror = () => reject(new Error('No se pudo cargar el Web Playback SDK de Spotify.'));
    document.head.append(script);
  });

  sdkReadyPromise = readyPromise;
  void readyPromise.catch(() => {
    if (sdkReadyPromise === readyPromise) {
      sdkReadyPromise = null;
    }
  });

  return readyPromise;
}

export class SpotifyPlayerEngine implements IPlayerEngine {
  private player: SpotifySdkPlayer | null = null;

  async connect(handlers: SpotifyPlayerHandlers) {
    await loadSpotifySdk();

    if (!window.Spotify) {
      throw new Error('Spotify no inicializó su Web Playback SDK.');
    }

    const player = new window.Spotify.Player({
      name: 'ARKLONE MUSIC',
      volume: 0.8,
      getOAuthToken: (callback) => {
        void spotifyAuthService.getAccessToken()
          .then(callback)
          .catch(() => handlers.onError('La sesión de Spotify venció. Vuelve a conectar tu cuenta.'));
      },
    });

    player.addListener('ready', ({ device_id }) => handlers.onReady(device_id));
    player.addListener('not_ready', () => handlers.onError('El dispositivo de Spotify dejó de estar disponible.'));
    player.addListener('player_state_changed', handlers.onStateChange);
    player.addListener('initialization_error', ({ message }) => handlers.onError(message));
    player.addListener('authentication_error', ({ message }) => handlers.onError(message));
    player.addListener('account_error', ({ message }) => {
      handlers.onError(`${message} El Web Playback SDK requiere Spotify Premium.`);
    });
    player.addListener('playback_error', ({ message }) => handlers.onError(message));

    this.player = player;
    const connected = await player.connect();

    if (!connected) {
      this.player = null;
      throw new Error('No se pudo conectar el reproductor de Spotify.');
    }
  }

  disconnect() {
    this.player?.disconnect();
    this.player = null;
  }

  activateElement() {
    return this.requirePlayer().activateElement();
  }

  togglePlay() {
    return this.requirePlayer().togglePlay();
  }

  play() {
    return this.requirePlayer().resume();
  }

  pause() {
    return this.requirePlayer().pause();
  }

  nextTrack() {
    return this.requirePlayer().nextTrack();
  }

  previousTrack() {
    return this.requirePlayer().previousTrack();
  }

  getCurrentState() {
    return this.requirePlayer().getCurrentState();
  }

  seek(positionSeconds: number) {
    return this.requirePlayer().seek(Math.max(positionSeconds, 0) * 1000);
  }

  setVolume(volume: number) {
    return this.requirePlayer().setVolume(Math.min(Math.max(volume, 0), 1));
  }

  private requirePlayer() {
    if (!this.player) {
      throw new Error('El reproductor de Spotify todavía no está conectado.');
    }

    return this.player;
  }
}
