const AUTHORIZATION_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const REFRESH_TOKEN_KEY = 'arklone.spotify.refresh-token';
const CODE_VERIFIER_KEY = 'arklone.spotify.code-verifier';
const OAUTH_STATE_KEY = 'arklone.spotify.oauth-state';
const PKCE_CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

const SCOPES = [
  'user-read-private',
  'user-library-read',
  'user-library-modify',
  'user-follow-read',
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-private',
  'streaming',
  'user-read-playback-state',
  'user-modify-playback-state',
].join(' ');

interface SpotifyConfiguration {
  clientId: string;
  redirectUri: string;
}

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
}

function getConfiguration(): SpotifyConfiguration {
  const clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID?.trim() ?? '';
  const redirectUri = import.meta.env.VITE_SPOTIFY_REDIRECT_URI?.trim()
    || `${window.location.origin}/spotify`;

  return { clientId, redirectUri };
}

function generateRandomString(length: number) {
  const values = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(values, (value) => PKCE_CHARACTERS[value % PKCE_CHARACTERS.length]).join('');
}

async function createCodeChallenge(verifier: string) {
  const encodedVerifier = new TextEncoder().encode(verifier);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encodedVerifier));
  let binary = '';

  for (const byte of digest) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function readJson(response: Response): Promise<unknown> {
  const responseText = await response.text();

  if (!responseText) {
    return null;
  }

  try {
    return JSON.parse(responseText) as unknown;
  } catch {
    throw new Error('Spotify devolvió una respuesta de autenticación inválida.');
  }
}

function getOAuthError(payload: unknown, status: number) {
  if (typeof payload === 'object' && payload !== null && 'error_description' in payload) {
    const description = payload.error_description;
    if (typeof description === 'string') {
      return description;
    }
  }

  return `Spotify rechazó la autenticación (HTTP ${status}).`;
}

function isTokenResponse(payload: unknown): payload is TokenResponse {
  return typeof payload === 'object'
    && payload !== null
    && 'access_token' in payload
    && typeof payload.access_token === 'string'
    && 'expires_in' in payload
    && typeof payload.expires_in === 'number';
}

function getStoredRefreshToken() {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
  if (refreshToken) {
    return refreshToken;
  }

  const legacyRefreshToken = sessionStorage.getItem(REFRESH_TOKEN_KEY);
  if (legacyRefreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, legacyRefreshToken);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  }

  return legacyRefreshToken;
}

class SpotifyAuthService {
  private accessToken: string | null = null;
  private accessTokenExpiresAt = 0;
  private refreshInProgress: Promise<string> | null = null;

  get isConfigured() {
    return getConfiguration().clientId.length > 0;
  }

  async startAuthorization() {
    const { clientId, redirectUri } = getConfiguration();
    if (!clientId) {
      throw new Error('Configura VITE_SPOTIFY_CLIENT_ID antes de conectar Spotify.');
    }

    const verifier = generateRandomString(64);
    const state = generateRandomString(32);
    const challenge = await createCodeChallenge(verifier);
    sessionStorage.setItem(CODE_VERIFIER_KEY, verifier);
    sessionStorage.setItem(OAUTH_STATE_KEY, state);

    const authorizationUrl = new URL(AUTHORIZATION_URL);
    authorizationUrl.search = new URLSearchParams({
      client_id: clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      scope: SCOPES,
      code_challenge_method: 'S256',
      code_challenge: challenge,
      state,
    }).toString();

    window.location.assign(authorizationUrl.toString());
  }

  async handleAuthorizationCallback() {
    const parameters = new URLSearchParams(window.location.search);
    const code = parameters.get('code');
    const returnedState = parameters.get('state');
    const providerError = parameters.get('error');

    if (!code && !providerError) {
      return false;
    }

    const expectedState = sessionStorage.getItem(OAUTH_STATE_KEY);
    const verifier = sessionStorage.getItem(CODE_VERIFIER_KEY);
    sessionStorage.removeItem(OAUTH_STATE_KEY);
    sessionStorage.removeItem(CODE_VERIFIER_KEY);
    this.cleanCallbackParameters();

    if (!expectedState || returnedState !== expectedState) {
      throw new Error('No se pudo validar la respuesta de inicio de sesión de Spotify.');
    }

    if (providerError) {
      throw new Error(
        providerError === 'access_denied'
          ? 'Se canceló la autorización de Spotify.'
          : `Spotify no autorizó la conexión (${providerError}).`,
      );
    }

    if (!code || !verifier) {
      throw new Error('Spotify devolvió una respuesta incompleta de autorización.');
    }

    await this.exchangeAuthorizationCode(code, verifier);
    return true;
  }

  async restoreSession() {
    if (!getStoredRefreshToken()) {
      return null;
    }

    return this.getAccessToken(true);
  }

  async getAccessToken(forceRefresh = false) {
    if (
      !forceRefresh
      && this.accessToken
      && Date.now() < this.accessTokenExpiresAt - 30_000
    ) {
      return this.accessToken;
    }

    if (!this.refreshInProgress) {
      this.refreshInProgress = this.refreshAccessToken().finally(() => {
        this.refreshInProgress = null;
      });
    }

    return this.refreshInProgress;
  }

  disconnect() {
    this.accessToken = null;
    this.accessTokenExpiresAt = 0;
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    sessionStorage.removeItem(CODE_VERIFIER_KEY);
    sessionStorage.removeItem(OAUTH_STATE_KEY);
  }

  private async exchangeAuthorizationCode(code: string, verifier: string) {
    const { clientId, redirectUri } = getConfiguration();
    const body = new URLSearchParams({
      client_id: clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: verifier,
    });

    await this.requestToken(body);
  }

  private async refreshAccessToken() {
    const { clientId } = getConfiguration();
    const refreshToken = getStoredRefreshToken();

    if (!clientId || !refreshToken) {
      this.accessToken = null;
      throw new Error('La sesión de Spotify venció. Vuelve a conectar tu cuenta.');
    }

    const body = new URLSearchParams({
      client_id: clientId,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });

    await this.requestToken(body, refreshToken);
    if (!this.accessToken) {
      throw new Error('Spotify no devolvió un token de acceso válido.');
    }
    return this.accessToken;
  }

  private async requestToken(body: URLSearchParams, previousRefreshToken?: string) {
    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const payload = await readJson(response);

    if (!response.ok) {
      throw new Error(getOAuthError(payload, response.status));
    }

    if (!isTokenResponse(payload)) {
      throw new Error('Spotify no devolvió los datos de token esperados.');
    }

    this.accessToken = payload.access_token;
    this.accessTokenExpiresAt = Date.now() + payload.expires_in * 1000;
    const refreshToken = payload.refresh_token ?? previousRefreshToken;

    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  }

  private cleanCallbackParameters() {
    const currentUrl = new URL(window.location.href);
    currentUrl.searchParams.delete('code');
    currentUrl.searchParams.delete('state');
    currentUrl.searchParams.delete('error');
    window.history.replaceState(null, document.title, `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`);
  }
}

export const spotifyAuthService = new SpotifyAuthService();
