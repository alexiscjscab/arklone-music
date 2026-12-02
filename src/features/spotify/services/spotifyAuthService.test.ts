import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { spotifyAuthService } from './spotifyAuthService';

const REFRESH_TOKEN_KEY = 'arklone.spotify.refresh-token';

beforeEach(() => {
  vi.stubEnv('VITE_SPOTIFY_CLIENT_ID', 'test-client-id');
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
    access_token: 'access-token',
    token_type: 'Bearer',
    expires_in: 3600,
    refresh_token: 'rotated-refresh-token',
  }), { status: 200 })));
});

afterEach(() => {
  spotifyAuthService.disconnect();
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('Spotify session persistence', () => {
  it('restores a refresh token persisted across page reloads', async () => {
    localStorage.setItem(REFRESH_TOKEN_KEY, 'saved-refresh-token');

    await expect(spotifyAuthService.restoreSession()).resolves.toBe('access-token');

    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('rotated-refresh-token');
    expect(sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
  });

  it('migrates a refresh token from the previous session-only storage', async () => {
    sessionStorage.setItem(REFRESH_TOKEN_KEY, 'legacy-refresh-token');

    await expect(spotifyAuthService.restoreSession()).resolves.toBe('access-token');

    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('rotated-refresh-token');
    expect(sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
  });
});
