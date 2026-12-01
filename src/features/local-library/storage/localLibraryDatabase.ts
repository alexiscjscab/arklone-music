import type { LocalPlaylist, LocalTrack } from '../types';

const DATABASE_NAME = 'arklone-music';
const DATABASE_VERSION = 1;
const TRACKS_STORE = 'tracks';
const PLAYLISTS_STORE = 'playlists';

interface StoredTrack {
  id: string;
  fileData: Blob;
  fileName: string;
  fileType: string;
  fileLastModified: number;
  title: string;
  artist: string;
  album: string | null;
  duration: number | null;
  artwork: string | null;
  metadataStatus: LocalTrack['metadataStatus'];
  addedAt: number;
}

let databasePromise: Promise<IDBDatabase> | null = null;

function openDatabase() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB no está disponible en este navegador.'));
  }

  if (databasePromise) {
    return databasePromise;
  }

  const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
  databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
    request.onupgradeneeded = () => {
      const database = request.result;

      if (!database.objectStoreNames.contains(TRACKS_STORE)) {
        database.createObjectStore(TRACKS_STORE, { keyPath: 'id' });
      }

      if (!database.objectStoreNames.contains(PLAYLISTS_STORE)) {
        database.createObjectStore(PLAYLISTS_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error ?? new Error('No se pudo abrir la base de datos local.'));
    };

    request.onblocked = () => {
      reject(new Error('La base de datos está bloqueada por otra pestaña de la aplicación.'));
    };
  });

  void databasePromise.catch(() => {
    databasePromise = null;
  });

  return databasePromise;
}

function transactionComplete(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => {
      reject(transaction.error ?? new Error('Falló una operación de almacenamiento local.'));
    };
    transaction.onabort = () => {
      reject(transaction.error ?? new Error('Se canceló una operación de almacenamiento local.'));
    };
  });
}

function requestResult<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      reject(request.error ?? new Error('No se pudieron leer datos del almacenamiento local.'));
    };
  });
}

function getAllRecords<T>(store: IDBObjectStore) {
  return store.getAll() as IDBRequest<T[]>;
}

function toStoredTrack(track: LocalTrack): StoredTrack {
  return {
    id: track.id,
    fileData: track.file,
    fileName: track.file.name,
    fileType: track.file.type,
    fileLastModified: track.file.lastModified,
    title: track.title,
    artist: track.artist,
    album: track.album,
    duration: track.duration,
    artwork: track.artwork,
    metadataStatus: track.metadataStatus,
    addedAt: track.addedAt,
  };
}

function fromStoredTrack(track: StoredTrack): LocalTrack {
  const file = new File([track.fileData], track.fileName, {
    type: track.fileType,
    lastModified: track.fileLastModified,
  });

  return {
    id: track.id,
    file,
    objectUrl: URL.createObjectURL(file),
    title: track.title,
    artist: track.artist,
    album: track.album,
    duration: track.duration,
    artwork: track.artwork,
    metadataStatus: track.metadataStatus,
    addedAt: track.addedAt,
  };
}

export async function loadLocalTracks() {
  const database = await openDatabase();
  const transaction = database.transaction(TRACKS_STORE, 'readonly');
  const completion = transactionComplete(transaction);
  const [records] = await Promise.all([
    requestResult(getAllRecords<StoredTrack>(transaction.objectStore(TRACKS_STORE))),
    completion,
  ]);
  return records.map(fromStoredTrack);
}

export async function loadLocalPlaylists() {
  const database = await openDatabase();
  const transaction = database.transaction(PLAYLISTS_STORE, 'readonly');
  const completion = transactionComplete(transaction);
  const [playlists] = await Promise.all([
    requestResult(getAllRecords<LocalPlaylist>(transaction.objectStore(PLAYLISTS_STORE))),
    completion,
  ]);
  return playlists;
}

export async function saveLocalTracks(tracks: LocalTrack[]) {
  const database = await openDatabase();
  const transaction = database.transaction(TRACKS_STORE, 'readwrite');
  const completion = transactionComplete(transaction);

  for (const track of tracks) {
    transaction.objectStore(TRACKS_STORE).put(toStoredTrack(track));
  }

  await completion;
}

export async function deleteLocalTrackAndPrunePlaylists(trackId: string) {
  const database = await openDatabase();
  const transaction = database.transaction([TRACKS_STORE, PLAYLISTS_STORE], 'readwrite');
  const completion = transactionComplete(transaction);
  const playlistStore = transaction.objectStore(PLAYLISTS_STORE);
  let updatedPlaylists: LocalPlaylist[] = [];
  const playlistRequest = getAllRecords<LocalPlaylist>(playlistStore);

  playlistRequest.onsuccess = () => {
    updatedPlaylists = playlistRequest.result.map((playlist) => {
      if (!playlist.trackIds.includes(trackId)) {
        return playlist;
      }

      const updatedPlaylist = {
        ...playlist,
        trackIds: playlist.trackIds.filter((id) => id !== trackId),
        updatedAt: Date.now(),
      };
      playlistStore.put(updatedPlaylist);
      return updatedPlaylist;
    });
  };

  transaction.objectStore(TRACKS_STORE).delete(trackId);
  await completion;
  return updatedPlaylists;
}

export async function saveLocalPlaylist(playlist: LocalPlaylist) {
  const database = await openDatabase();
  const transaction = database.transaction(PLAYLISTS_STORE, 'readwrite');
  const completion = transactionComplete(transaction);
  transaction.objectStore(PLAYLISTS_STORE).put(playlist);
  await completion;
}

export async function deleteLocalPlaylist(playlistId: string) {
  const database = await openDatabase();
  const transaction = database.transaction(PLAYLISTS_STORE, 'readwrite');
  const completion = transactionComplete(transaction);
  transaction.objectStore(PLAYLISTS_STORE).delete(playlistId);
  await completion;
}
