export interface IPlayerEngine {
  play(): Promise<void>;
  pause(): void | Promise<void>;
  seek(positionSeconds: number): void | Promise<void>;
  setVolume(volume: number): void | Promise<void>;
}
