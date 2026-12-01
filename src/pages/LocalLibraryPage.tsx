import { useMemo, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Disc3, FileAudio2, Music2, Pause, Play, Search, Trash2, Upload } from 'lucide-react';
import styled from 'styled-components';
import { useLocalLibraryStore } from '../features/local-library/store/localLibraryStore';
import { useLocalPlayerStore } from '../features/local-library/store/localPlayerStore';
import type { LocalTrack } from '../features/local-library/types';

type SortOption = 'recent' | 'title' | 'artist' | 'duration';

function isSortOption(value: string): value is SortOption {
  return value === 'recent' || value === 'title' || value === 'artist' || value === 'duration';
}

const Page = styled.section`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const HeadingRow = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px;

  @media (max-width: 600px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

const Title = styled.h1`
  margin: 0;
  font-size: clamp(1.8rem, 4vw, 2.65rem);
  letter-spacing: -0.045em;
`;

const Description = styled.p`
  margin: 8px 0 0;
  color: #9296a8;
  font-size: 0.9rem;
`;

const ImportButton = styled.button`
  height: 44px;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 9px;
  padding: 0 16px;
  border: 1px solid rgba(167, 142, 255, 0.36);
  border-radius: 12px;
  color: #f5f2ff;
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.85), rgba(103, 78, 196, 0.86));
  box-shadow: 0 8px 22px rgba(100, 72, 196, 0.17);
  font-size: 0.87rem;
  font-weight: 700;
  transition: filter 150ms ease;

  &:hover:not(:disabled) {
    filter: brightness(1.12);
  }

  &:focus-visible {
    outline: 2px solid #c4b3ff;
    outline-offset: 3px;
  }

  &:disabled {
    cursor: wait;
    opacity: 0.7;
  }
`;

const HiddenFileInput = styled.input`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  clip-path: inset(50%);
`;

const ImportError = styled.p`
  margin: -12px 0 0;
  color: #ffb8a8;
  font-size: 0.84rem;
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;

  @media (max-width: 600px) {
    align-items: stretch;
    flex-direction: column;
  }
`;

const SearchBox = styled.label`
  height: 42px;
  display: flex;
  flex: 1;
  align-items: center;
  gap: 10px;
  padding: 0 13px;
  border: 1px solid rgba(177, 181, 216, 0.11);
  border-radius: 11px;
  color: #82869a;
  background: rgba(18, 20, 32, 0.76);

  &:focus-within {
    border-color: rgba(139, 92, 246, 0.42);
  }
`;

const SearchInput = styled.input`
  width: 100%;
  border: 0;
  outline: 0;
  color: #f1f1f6;
  background: transparent;
  font-size: 0.86rem;

  &::placeholder {
    color: #777b8d;
  }
`;

const SortSelect = styled.select`
  height: 42px;
  min-width: 150px;
  padding: 0 12px;
  border: 1px solid rgba(177, 181, 216, 0.11);
  border-radius: 11px;
  color: #c6c8d3;
  background: #141624;
  font-size: 0.84rem;
`;

const FilterButton = styled.button<{ $active: boolean }>`
  height: 42px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 13px;
  border: 1px solid ${({ $active }) => ($active ? 'rgba(139, 92, 246, 0.4)' : 'rgba(177, 181, 216, 0.11)')};
  border-radius: 11px;
  color: ${({ $active }) => ($active ? '#c9b9ff' : '#a6a9b8')};
  background: ${({ $active }) => ($active ? 'rgba(139, 92, 246, 0.1)' : 'rgba(18, 20, 32, 0.76)')};
  font-size: 0.84rem;
`;

const Summary = styled.p`
  margin: -8px 0 0;
  color: #777b8d;
  font-size: 0.8rem;
`;

const TrackList = styled.div`
  display: flex;
  flex-direction: column;
  border: 1px solid rgba(177, 181, 216, 0.09);
  border-radius: 16px;
  overflow: hidden;
  background: rgba(16, 18, 29, 0.64);
`;

const TrackRow = styled.article<{ $active: boolean }>`
  min-height: 76px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(90px, 0.5fr) 70px 38px 38px;
  align-items: center;
  gap: 16px;
  padding: 10px 16px;
  background: ${({ $active }) => ($active ? 'rgba(139, 92, 246, 0.06)' : 'transparent')};

  & + & {
    border-top: 1px solid rgba(177, 181, 216, 0.07);
  }

  &:hover {
    background: rgba(255, 255, 255, 0.018);
  }

  @media (max-width: 600px) {
    grid-template-columns: minmax(0, 1fr) 46px 34px 34px;
    gap: 6px;
    padding: 10px;
  }
`;

const TrackMain = styled.div`
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Artwork = styled.div`
  width: 48px;
  height: 48px;
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  overflow: hidden;
  border: 1px solid rgba(177, 181, 216, 0.12);
  border-radius: 10px;
  color: rgba(230, 224, 255, 0.82);
  background:
    radial-gradient(circle at 75% 15%, rgba(52, 200, 220, 0.46), transparent 35%),
    linear-gradient(145deg, rgba(139, 92, 246, 0.5), #171827 72%);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const TrackText = styled.div`
  min-width: 0;
`;

const TrackTitle = styled.p`
  overflow: hidden;
  margin: 0 0 4px;
  color: #eaebf3;
  font-size: 0.88rem;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const TrackSubtitle = styled.p`
  overflow: hidden;
  margin: 0;
  color: #85899b;
  font-size: 0.77rem;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Album = styled.p`
  overflow: hidden;
  margin: 0;
  color: #8d91a2;
  font-size: 0.8rem;
  text-overflow: ellipsis;
  white-space: nowrap;

  @media (max-width: 600px) {
    display: none;
  }
`;

const Duration = styled.p`
  margin: 0;
  color: #a4a7b5;
  font-variant-numeric: tabular-nums;
  font-size: 0.8rem;
  text-align: right;
`;

const RemoveButton = styled.button`
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 9px;
  color: #777b8d;
  background: transparent;

  &:hover,
  &:focus-visible {
    color: #ff8e9b;
    background: rgba(255, 90, 110, 0.08);
  }
`;

const PlaybackButton = styled.button<{ $active: boolean }>`
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 9px;
  color: ${({ $active }) => ($active ? '#c8b7ff' : '#85899b')};
  background: transparent;

  &:hover,
  &:focus-visible {
    color: #ffffff;
    background: rgba(139, 92, 246, 0.12);
  }
`;

const EmptyState = styled.div`
  min-height: 280px;
  display: grid;
  place-items: center;
  padding: 24px;
  border: 1px dashed rgba(177, 181, 216, 0.13);
  border-radius: 18px;
  color: #85899b;
  background: rgba(18, 20, 32, 0.35);
  text-align: center;

  svg {
    margin-bottom: 12px;
    color: #a28ce8;
  }

  h2 {
    margin: 0 0 6px;
    color: #e5e6ef;
    font-size: 1.05rem;
  }

  p {
    max-width: 380px;
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.6;
  }
`;

const Notice = styled.p`
  margin: -8px 0 0;
  color: #74788b;
  font-size: 0.78rem;
  line-height: 1.5;
`;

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
