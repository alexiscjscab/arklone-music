import { parseBlob } from 'music-metadata';
import type { LocalTrack } from '../types';

function getFallbackTitle(fileName: string) {
  return fileName.replace(/\.[^.]+$/, '');
}

function getArtworkDataUrl(data: Uint8Array, mimeType: string) {
  let binary = '';
  const chunkSize = 0x8000;

  for (let offset = 0; offset < data.length; offset += chunkSize) {
    binary += String.fromCharCode(...data.subarray(offset, offset + chunkSize));
  }

  return `data:${mimeType};base64,${btoa(binary)}`;
}

export async function parseAudioFile(file: File): Promise<LocalTrack> {
  const objectUrl = URL.createObjectURL(file);
  const fallbackTrack: LocalTrack = {
    id: crypto.randomUUID(),
    file,
    objectUrl,
    title: getFallbackTitle(file.name),
    artist: 'Artista desconocido',
    album: null,
    duration: null,
    artwork: null,
    metadataStatus: 'unreadable',
    addedAt: Date.now(),
  };

  try {
    const metadata = await parseBlob(file);
    const picture = metadata.common.picture?.[0];
    const title = metadata.common.title?.trim();
    const artist = metadata.common.artist?.trim();
    const album = metadata.common.album?.trim();
    const hasEmbeddedMetadata = Boolean(title || artist || album || picture);
    const duration = metadata.format.duration;

    return {
      ...fallbackTrack,
      title: title || fallbackTrack.title,
      artist: artist || fallbackTrack.artist,
      album: album || null,
      duration: typeof duration === 'number' && Number.isFinite(duration) ? duration : null,
      artwork: picture ? getArtworkDataUrl(picture.data, picture.format) : null,
      metadataStatus: hasEmbeddedMetadata ? 'available' : 'missing',
    };
  } catch (error) {
    console.warn(`No se pudieron leer las etiquetas de "${file.name}".`, error);
    return fallbackTrack;
  }
}
