import { useMemo, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Disc3, FileAudio2, Music2, Pause, Play, Search, Trash2, Upload } from 'lucide-react';
import { useLocalLibraryStore } from '../features/local-library/store/localLibraryStore';
import { useLocalPlayerStore } from '../features/local-library/store/localPlayerStore';
import type { LocalTrack } from '../features/local-library/types';
import {
  Page,
  HeadingRow,
  Title,
  Description,
  ImportButton,
  HiddenFileInput,
  ImportError,
  Toolbar,
  SearchBox,
  SearchInput,
  SortSelect,
  FilterButton,
  Summary,
  TrackList,
  TrackRow,
  TrackMain,
  Artwork,
  TrackText,
  TrackTitle,
  TrackSubtitle,
  Album,
  Duration,
  RemoveButton,
  PlaybackButton,
  EmptyState,
  Notice,
} from './LocalLibraryPage.styles';

type SortOption = 'recent' | 'title' | 'artist' | 'duration';

function isSortOption(value: string): value is SortOption {
  return value === 'recent' || value === 'title' || value === 'artist' || value === 'duration';
}

function formatDuration(duration: number | null) {
  if (duration === null) {
    return '--:--';
  }

  const minutes = Math.floor(duration / 60);
  const seconds = Math.floor(duration % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function matchesSearch(track: LocalTrack, query: string) {
  const searchableText = [track.title, track.artist, track.album, track.file.name]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase();

  return searchableText.includes(query.toLocaleLowerCase());
}

export function LocalLibraryPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tracks = useLocalLibraryStore((state) => state.tracks);
  const isHydrating = useLocalLibraryStore((state) => state.isHydrating);
  const isImporting = useLocalLibraryStore((state) => state.isImporting);
  const importError = useLocalLibraryStore((state) => state.importError);
  const storageError = useLocalLibraryStore((state) => state.storageError);
  const importFiles = useLocalLibraryStore((state) => state.importFiles);
  const removeTrack = useLocalLibraryStore((state) => state.removeTrack);
  const clearImportError = useLocalLibraryStore((state) => state.clearImportError);
  const setImportError = useLocalLibraryStore((state) => state.setImportError);
  const currentTrackId = useLocalPlayerStore((state) => state.currentTrackId);
  const isPlaying = useLocalPlayerStore((state) => state.isPlaying);
  const playTrack = useLocalPlayerStore((state) => state.playTrack);
  const togglePlay = useLocalPlayerStore((state) => state.togglePlay);
  const stopPlayback = useLocalPlayerStore((state) => state.stop);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [artworkOnly, setArtworkOnly] = useState(false);

  const visibleTracks = useMemo(() => {
    const filteredTracks = tracks.filter((track) => (
      matchesSearch(track, query) && (!artworkOnly || track.artwork !== null)
    ));

    return filteredTracks.sort((first, second) => {
      switch (sortBy) {
        case 'title':
          return first.title.localeCompare(second.title);
        case 'artist':
          return first.artist.localeCompare(second.artist);
        case 'duration':
          return (second.duration ?? -1) - (first.duration ?? -1);
        case 'recent':
          return second.addedAt - first.addedAt;
      }
    });
  }, [artworkOnly, query, sortBy, tracks]);

  async function handleImport(files: File[]) {
    clearImportError();

    try {
      await importFiles(files);
    } catch (error) {
      console.error('Falló la importación de archivos locales.', error);
      setImportError('Ocurrió un error inesperado al importar los archivos.');
    }
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    void handleImport(Array.from(event.dataTransfer.files));
  }

  function handleTrackPlayback(trackId: string) {
    if (trackId === currentTrackId) {
      void togglePlay();
      return;
    }

    void playTrack(trackId);
  }

  function handleTrackRemoval(track: LocalTrack) {
    if (currentTrackId === track.id) {
      stopPlayback();
    }

    void removeTrack(track.id);
  }

  return (
    <Page
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <HeadingRow>
        <div>
          <Title>Música local</Title>
          <Description>Importa y organiza los archivos de audio de tu dispositivo.</Description>
        </div>
        <HiddenFileInput
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.flac,.m4a,.aac,.ogg,.opus,.wma,.aiff,.alac"
          multiple
          aria-label="Seleccionar archivos de audio"
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            void handleImport(files);
            event.currentTarget.value = '';
          }}
        />
        <ImportButton
          type="button"
          disabled={isImporting || isHydrating}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={17} />
          {isHydrating ? 'Cargando biblioteca…' : isImporting ? 'Importando…' : 'Importar música'}
        </ImportButton>
      </HeadingRow>

      {importError && <ImportError role="status">{importError}</ImportError>}
      {storageError && <ImportError role="alert">{storageError}</ImportError>}

      <Toolbar>
        <SearchBox>
          <Search size={17} aria-hidden="true" />
          <SearchInput
            type="search"
            aria-label="Buscar en la música local"
            placeholder="Buscar canción, artista o álbum"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </SearchBox>
        <SortSelect
          aria-label="Ordenar música"
          value={sortBy}
          onChange={(event) => {
            const value = event.currentTarget.value;
            setSortBy(isSortOption(value) ? value : 'recent');
          }}
        >
          <option value="recent">Añadidas recientemente</option>
          <option value="title">Título</option>
          <option value="artist">Artista</option>
          <option value="duration">Duración</option>
        </SortSelect>
        <FilterButton
          type="button"
          $active={artworkOnly}
          aria-pressed={artworkOnly}
          onClick={() => setArtworkOnly((active) => !active)}
        >
          <Disc3 size={16} />
          Con portada
        </FilterButton>
      </Toolbar>

      <Summary>
        {visibleTracks.length} {visibleTracks.length === 1 ? 'canción' : 'canciones'}
        {tracks.length !== visibleTracks.length ? ` de ${tracks.length}` : ''}
      </Summary>

      {isHydrating ? (
        <EmptyState>
          <div>
            <FileAudio2 size={30} aria-hidden="true" />
            <h2>Cargando tu biblioteca</h2>
            <p>Estamos restaurando tus canciones y metadatos guardados en este dispositivo.</p>
          </div>
        </EmptyState>
      ) : visibleTracks.length > 0 ? (
        <TrackList aria-label="Canciones locales">
          {visibleTracks.map((track) => (
            <TrackRow key={track.id} $active={currentTrackId === track.id}>
              <TrackMain>
                <Artwork>
                  {track.artwork
                    ? <img src={track.artwork} alt={`Portada de ${track.album || track.title}`} />
                    : <Music2 size={20} aria-hidden="true" />}
                </Artwork>
                <TrackText>
                  <TrackTitle title={track.title}>{track.title}</TrackTitle>
                  <TrackSubtitle title={`${track.artist} · ${track.file.name}`}>
                    {track.artist}
                    {track.metadataStatus === 'unreadable' && ' · Etiquetas no disponibles'}
                    {track.metadataStatus === 'missing' && ' · Sin etiquetas incrustadas'}
                  </TrackSubtitle>
                </TrackText>
              </TrackMain>
              <Album title={track.album || 'Álbum desconocido'}>
                {track.album || 'Álbum desconocido'}
              </Album>
              <Duration aria-label={`Duración ${formatDuration(track.duration)}`}>
                {formatDuration(track.duration)}
              </Duration>
              <PlaybackButton
                type="button"
                $active={currentTrackId === track.id && isPlaying}
                aria-label={currentTrackId === track.id && isPlaying
                  ? `Pausar ${track.title}`
                  : `Reproducir ${track.title}`}
                onClick={() => handleTrackPlayback(track.id)}
              >
                {currentTrackId === track.id && isPlaying
                  ? <Pause size={16} fill="currentColor" />
                  : <Play size={16} fill="currentColor" />}
              </PlaybackButton>
              <RemoveButton
                type="button"
                aria-label={`Quitar ${track.title} de la biblioteca`}
                onClick={() => handleTrackRemoval(track)}
              >
                <Trash2 size={16} />
              </RemoveButton>
            </TrackRow>
          ))}
        </TrackList>
      ) : (
        <EmptyState>
          <div>
            {tracks.length > 0 ? <Search size={28} /> : <FileAudio2 size={30} />}
            <h2>{tracks.length > 0 ? 'No encontramos canciones' : 'Tu música empieza aquí'}</h2>
            <p>
              {tracks.length > 0
                ? 'Prueba con otro término o desactiva el filtro de portadas.'
                : 'Selecciona archivos de audio o arrástralos a esta página para agregarlos a tu biblioteca.'}
            </p>
          </div>
        </EmptyState>
      )}

      <Notice>
        Las canciones y sus metadatos se guardan en este dispositivo mediante IndexedDB; no se
        suben a un servidor.
      </Notice>
    </Page>
  );
}
