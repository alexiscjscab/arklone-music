import { create } from 'zustand';
import {
  deleteLocalPlaylist,
  deleteLocalTrackAndPrunePlaylists,
  loadLocalPlaylists,
  loadLocalTracks,
  saveLocalPlaylist,
  saveLocalTracks,
} from '../storage/localLibraryDatabase';
import type { LocalPlaylist, LocalTrack } from '../types';

interface LocalLibraryState {
  tracks: LocalTrack[];
  playlists: LocalPlaylist[];
  isHydrating: boolean;
  hasHydrated: boolean;
  isImporting: boolean;
  importError: string | null;
  storageError: string | null;
  playlistError: string | null;
  hydrate: () => Promise<void>;
  importFiles: (files: File[]) => Promise<void>;
  removeTrack: (trackId: string) => Promise<void>;
  createPlaylist: (name: string) => Promise<string | null>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addTrackToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  clearImportError: () => void;
  clearPlaylistError: () => void;
  setImportError: (message: string) => void;
}

function getFileKey(file: File) {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

function isAudioFile(file: File) {
  return file.type.startsWith('audio/') || /\.(mp3|wav|flac|m4a|aac|ogg|opus|wma|aiff|alac)$/i.test(file.name);
}

function reportStorageFailure(message: string, error: unknown) {
  console.error(message, error);
}

export const useLocalLibraryStore = create<LocalLibraryState>((set, get) => ({
  tracks: [],
  playlists: [],
  isHydrating: false,
  hasHydrated: false,
  isImporting: false,
  importError: null,
  storageError: null,
  playlistError: null,
  hydrate: async () => {
    if (get().isHydrating || get().hasHydrated) {
      return;
    }

    set({ isHydrating: true, storageError: null });

    try {
      const [tracks, playlists] = await Promise.all([loadLocalTracks(), loadLocalPlaylists()]);
      set({ tracks, playlists, hasHydrated: true });
    } catch (error) {
      reportStorageFailure('No se pudo restaurar la biblioteca local.', error);
      set({
        hasHydrated: true,
        storageError: 'No se pudo acceder al almacenamiento local. Los cambios de esta sesión no se conservarán.',
      });
    } finally {
      set({ isHydrating: false });
    }
  },
  importFiles: async (files) => {
    if (!get().hasHydrated) {
      set({ importError: 'Espera a que termine de cargar la biblioteca.' });
      return;
    }

    if (get().isImporting) {
      set({ importError: 'Espera a que termine la importación actual.' });
      return;
    }

    const audioFiles = files.filter(isAudioFile);
    const containsUnsupportedFiles = audioFiles.length !== files.length;
    const existingKeys = new Set(get().tracks.map(({ file }) => getFileKey(file)));
    const newFiles = audioFiles.filter((file) => !existingKeys.has(getFileKey(file)));

    if (newFiles.length === 0) {
      set({
        importError: containsUnsupportedFiles
          ? 'No se importaron archivos: selecciona formatos de audio compatibles.'
          : audioFiles.length > 0
            ? 'Los archivos seleccionados ya están en tu biblioteca.'
            : 'Selecciona uno o más archivos de audio.',
      });
      return;
    }

    set({
      isImporting: true,
      importError: containsUnsupportedFiles
        ? 'Se omitieron los archivos que no son de audio.'
        : null,
    });

    try {
      const { parseAudioFile } = await import('../services/parseAudioFile');
      const results = await Promise.allSettled(newFiles.map(parseAudioFile));
      const importedTracks = results.flatMap((result) => (
        result.status === 'fulfilled' ? [result.value] : []
      ));
      const failedCount = results.length - importedTracks.length;
      let persistenceFailed = false;

      if (importedTracks.length > 0) {
        try {
          await saveLocalTracks(importedTracks);
        } catch (error) {
          persistenceFailed = true;
          reportStorageFailure('No se pudieron guardar las canciones importadas.', error);
        }
      }

      set((state) => ({
        tracks: [...state.tracks, ...importedTracks],
        importError: failedCount > 0
          ? `No se pudieron importar ${failedCount} archivo${failedCount === 1 ? '' : 's'}.`
          : containsUnsupportedFiles
            ? 'Se omitieron los archivos que no son de audio.'
            : null,
        storageError: persistenceFailed
          ? 'Se agregaron las canciones a esta sesión, pero no se pudieron guardar permanentemente.'
          : null,
      }));
    } finally {
      set({ isImporting: false });
    }
  },
  removeTrack: async (trackId) => {
    const track = get().tracks.find(({ id }) => id === trackId);

    if (!track) {
      return;
    }

    try {
      const playlists = await deleteLocalTrackAndPrunePlaylists(trackId);
      URL.revokeObjectURL(track.objectUrl);
      set((state) => ({
        tracks: state.tracks.filter(({ id }) => id !== trackId),
        playlists,
        storageError: null,
      }));
    } catch (error) {
      reportStorageFailure('No se pudo quitar la canción del almacenamiento local.', error);
      set({ storageError: 'No se pudo quitar la canción del almacenamiento local.' });
    }
  },
  createPlaylist: async (name) => {
    const trimmedName = name.trim();

    if (!trimmedName) {
      set({ playlistError: 'Escribe un nombre para la playlist.' });
      return null;
    }

    const duplicateName = get().playlists.some(
      (playlist) => playlist.name.toLocaleLowerCase() === trimmedName.toLocaleLowerCase(),
    );

    if (duplicateName) {
      set({ playlistError: 'Ya existe una playlist con ese nombre.' });
      return null;
    }

    const now = Date.now();
    const playlist: LocalPlaylist = {
      id: crypto.randomUUID(),
      name: trimmedName,
      trackIds: [],
      createdAt: now,
      updatedAt: now,
    };

    try {
      await saveLocalPlaylist(playlist);
      set((state) => ({
        playlists: [...state.playlists, playlist],
        playlistError: null,
        storageError: null,
      }));
      return playlist.id;
    } catch (error) {
      reportStorageFailure('No se pudo guardar la playlist.', error);
      set({ playlistError: 'No se pudo guardar la playlist en este dispositivo.' });
      return null;
    }
  },
  deletePlaylist: async (playlistId) => {
    try {
      await deleteLocalPlaylist(playlistId);
      set((state) => ({
        playlists: state.playlists.filter(({ id }) => id !== playlistId),
        playlistError: null,
        storageError: null,
      }));
    } catch (error) {
      reportStorageFailure('No se pudo eliminar la playlist.', error);
      set({ playlistError: 'No se pudo eliminar la playlist del dispositivo.' });
    }
  },
  addTrackToPlaylist: async (playlistId, trackId) => {
    const playlist = get().playlists.find(({ id }) => id === playlistId);
    const trackExists = get().tracks.some(({ id }) => id === trackId);

    if (!playlist || !trackExists) {
      set({ playlistError: 'La canción o la playlist ya no están disponibles.' });
      return;
    }

    if (playlist.trackIds.includes(trackId)) {
      set({ playlistError: 'Esa canción ya está en la playlist.' });
      return;
    }

    const updatedPlaylist: LocalPlaylist = {
      ...playlist,
      trackIds: [...playlist.trackIds, trackId],
      updatedAt: Date.now(),
    };

    try {
      await saveLocalPlaylist(updatedPlaylist);
      set((state) => ({
        playlists: state.playlists.map((item) => item.id === playlistId ? updatedPlaylist : item),
        playlistError: null,
        storageError: null,
      }));
    } catch (error) {
      reportStorageFailure('No se pudo agregar la canción a la playlist.', error);
      set({ playlistError: 'No se pudo actualizar la playlist en este dispositivo.' });
    }
  },
  removeTrackFromPlaylist: async (playlistId, trackId) => {
    const playlist = get().playlists.find(({ id }) => id === playlistId);

    if (!playlist || !playlist.trackIds.includes(trackId)) {
      return;
    }

    const updatedPlaylist: LocalPlaylist = {
      ...playlist,
      trackIds: playlist.trackIds.filter((id) => id !== trackId),
      updatedAt: Date.now(),
    };

    try {
      await saveLocalPlaylist(updatedPlaylist);
      set((state) => ({
        playlists: state.playlists.map((item) => item.id === playlistId ? updatedPlaylist : item),
        playlistError: null,
        storageError: null,
      }));
    } catch (error) {
      reportStorageFailure('No se pudo quitar la canción de la playlist.', error);
      set({ playlistError: 'No se pudo actualizar la playlist en este dispositivo.' });
    }
  },
  clearImportError: () => set({ importError: null }),
  clearPlaylistError: () => set({ playlistError: null }),
  setImportError: (message) => set({ importError: message }),
}));
