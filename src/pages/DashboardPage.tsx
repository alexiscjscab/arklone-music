import { ArrowUpRight, Library, Music2, Wifi } from 'lucide-react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { usePlaybackSourceStore } from '../core/player/playbackSourceStore';
import { useLocalLibraryStore } from '../features/local-library/store/localLibraryStore';
import { useLocalPlayerStore } from '../features/local-library/store/localPlayerStore';
import { useSpotifyStore } from '../features/spotify/store/spotifyStore';

const Page = styled.section`
  display: flex;
  flex-direction: column;
  gap: 28px;
`;

const Welcome = styled.div`
  min-height: 190px;
  display: flex;
  align-items: flex-end;
  padding: 30px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 22px;
  overflow: hidden;
  background:
    radial-gradient(circle at 88% 10%, rgba(67, 208, 213, 0.13), transparent 12rem),
    radial-gradient(circle at 15% 130%, rgba(139, 92, 246, 0.24), transparent 18rem),
    linear-gradient(135deg, rgba(22, 24, 39, 0.96), rgba(15, 16, 27, 0.96));

  @media (max-width: 600px) {
    min-height: 160px;
    padding: 22px;
  }
`;

const Eyebrow = styled.p`
  margin: 0 0 8px;
  color: #aaa0cc;
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
`;

const Heading = styled.h1`
  margin: 0;
  font-size: clamp(2rem, 5vw, 3.8rem);
  line-height: 1;
  letter-spacing: -0.055em;
`;

const SourceGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;

  @media (max-width: 860px) {
    grid-template-columns: 1fr;
  }
`;

const SourceCard = styled(Link)`
  min-height: 132px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 18px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 16px;
  color: inherit;
  text-decoration: none;
  background: rgba(18, 20, 32, 0.82);
  transition: border-color 150ms ease, transform 150ms ease;

  &:hover {
    border-color: rgba(139, 92, 246, 0.24);
    transform: translateY(-2px);
  }

  &:focus-visible {
    outline: 2px solid #a98aff;
    outline-offset: 3px;
  }
`;

const CardTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #9da1b2;
`;

const CardTitle = styled.h2`
  margin: 0;
  color: #eff0f6;
  font-size: 1rem;
`;

const PlaybackCard = styled.section`
  min-height: 142px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 22px;
  border: 1px solid rgba(177, 181, 216, 0.1);
  border-radius: 18px;
  background: rgba(18, 20, 32, 0.72);

  h2 {
    margin: 0 0 8px;
    font-size: 1.08rem;
  }

  p {
    margin: 0;
    color: #9296a8;
    font-size: 0.86rem;
    line-height: 1.5;
  }

  @media (max-width: 600px) {
    align-items: flex-start;
    flex-direction: column;
  }
`;

const PlaybackLink = styled(Link)`
  min-height: 40px;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 14px;
  border: 1px solid rgba(167, 142, 255, 0.26);
  border-radius: 10px;
  color: #e8e2ff;
  background: rgba(117, 88, 207, 0.25);
  font-size: 0.82rem;
  font-weight: 650;
  text-decoration: none;

  &:hover,
  &:focus-visible {
    border-color: rgba(167, 142, 255, 0.55);
    background: rgba(117, 88, 207, 0.4);
  }
`;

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
      </Welcome>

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
