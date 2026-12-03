const API_ORIGIN = 'https://lrclib.net';

export interface LyricsRequest {
  trackName: string;
  artistName: string;
  albumName?: string;
  durationSeconds?: number;
}

export interface LyricsRecord {
  trackName: string;
  artistName: string;
  albumName: string;
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

export class LyricsApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = 'LyricsApiError';
  }
}

function isLyricsRecord(value: unknown): value is LyricsRecord {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return 'trackName' in value
    && typeof value.trackName === 'string'
    && 'artistName' in value
    && typeof value.artistName === 'string'
    && 'albumName' in value
    && typeof value.albumName === 'string'
    && 'duration' in value
    && typeof value.duration === 'number'
    && 'instrumental' in value
    && typeof value.instrumental === 'boolean'
    && 'plainLyrics' in value
    && (typeof value.plainLyrics === 'string' || value.plainLyrics === null)
    && 'syncedLyrics' in value
    && (typeof value.syncedLyrics === 'string' || value.syncedLyrics === null);
}

export async function getLyrics(
  request: LyricsRequest,
  signal?: AbortSignal,
): Promise<LyricsRecord | null> {
  const parameters = new URLSearchParams({
    track_name: request.trackName,
    artist_name: request.artistName,
  });

  if (request.albumName) {
    parameters.set('album_name', request.albumName);
  }

  if (request.durationSeconds && request.durationSeconds > 0) {
    parameters.set('duration', String(Math.round(request.durationSeconds)));
  }

  const response = await fetch(`${API_ORIGIN}/api/get?${parameters.toString()}`, {
    headers: { 'Lrclib-Client': 'Arklone-Music/1.0 (https://github.com/alexiscjscab/arklone-music)' },
    signal,
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    const retryAfter = response.headers.get('Retry-After');
    const message = response.status === 429
      ? 'El servicio de letras está temporalmente limitado. Intenta de nuevo más tarde.'
      : `No se pudieron cargar las letras (HTTP ${response.status}).`;
    throw new LyricsApiError(
      message,
      response.status,
      retryAfter ? Number(retryAfter) : null,
    );
  }

  const payload: unknown = await response.json();
  if (!isLyricsRecord(payload)) {
    throw new LyricsApiError('El servicio de letras devolvió una respuesta no válida.', response.status);
  }

  return payload;
}
