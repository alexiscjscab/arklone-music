import { ArrowUpRight, Library, Music2, Wifi } from 'lucide-react';
import { usePlaybackSourceStore } from '../core/player/playbackSourceStore';
import { useLocalLibraryStore } from '../features/local-library/store/localLibraryStore';
import { useLocalPlayerStore } from '../features/local-library/store/localPlayerStore';
import { useSpotifyStore } from '../features/spotify/store/spotifyStore';
import { PwaInstallCard } from '../features/pwa/PwaInstallCard';
import {
  Page,
  Welcome,
  Eyebrow,
  Heading,
  Logo,
  SourceGrid,
  SourceCard,
  CardTop,
  CardTitle,
  PlaybackCard,
  PlaybackLink,
} from './DashboardPage.styles';

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) {
    return 'Buenos días';
  }

  return hour < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export function DashboardPage() {
  const tracks = useLocalLibraryStore((state) => state.tracks);
  const currentLocalTrackId = useLocalPlayerStore((state) => state.currentTrackId);
  const activeSource = usePlaybackSourceStore((state) => state.activeSource);
  const spotifyTrack = useSpotifyStore(
    (state) => state.playbackState?.track_window.current_track ?? null,
  );
  const localTrack = tracks.find(({ id }) => id === currentLocalTrackId) ?? null;
  const activeTrackTitle = activeSource === 'spotify'
    ? spotifyTrack?.name
    : activeSource === 'local' ? localTrack?.title : null;
  const activeArtist = activeSource === 'spotify'
    ? spotifyTrack?.artists.map(({ name }) => name).join(', ')
    : activeSource === 'local' ? localTrack?.artist : null;

  return (
    <Page>
      <Welcome>
        <div>
          <Eyebrow>Biblioteca personal</Eyebrow>
          <Heading>{getGreeting()}</Heading>
        </div>
        <Logo src="/pwa-512x512.png" alt="ARKLONE MUSIC" />
      </Welcome>

      <PwaInstallCard />

      <SourceGrid>
        <SourceCard to="/library">
          <CardTop><Library size={20} /><ArrowUpRight size={16} /></CardTop>
          <CardTitle>Mi biblioteca</CardTitle>
        </SourceCard>
        <SourceCard to="/local">
          <CardTop><Music2 size={20} /><ArrowUpRight size={16} /></CardTop>
          <CardTitle>Música local</CardTitle>
        </SourceCard>
        <SourceCard to="/spotify">
          <CardTop><Wifi size={20} /><ArrowUpRight size={16} /></CardTop>
          <CardTitle>Spotify</CardTitle>
        </SourceCard>
      </SourceGrid>

      <PlaybackCard aria-live="polite">
        <div>
          <h2>{activeTrackTitle ? 'Reproducción actual' : 'Empieza a escuchar'}</h2>
          <p>
            {activeTrackTitle
              ? `${activeTrackTitle} · ${activeArtist || 'Artista desconocido'}`
              : 'Explora tu biblioteca o conecta Spotify para reproducir música.'}
          </p>
        </div>
        <PlaybackLink to={activeSource === 'spotify' ? '/spotify' : activeSource === 'local' ? '/local' : '/library'}>
          {activeTrackTitle ? 'Ir al reproductor' : 'Explorar música'}
          <ArrowUpRight size={16} aria-hidden="true" />
        </PlaybackLink>
      </PlaybackCard>
    </Page>
  );
}
