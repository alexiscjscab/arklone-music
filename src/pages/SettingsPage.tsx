import { ArrowUpRight, Database, ShieldCheck, Wifi } from 'lucide-react';
import { useLocalLibraryStore } from '../features/local-library/store/localLibraryStore';
import { useSpotifyStore } from '../features/spotify/store/spotifyStore';
import { PwaInstallCard } from '../features/pwa/PwaInstallCard';
import {
  Page,
  Heading,
  Cards,
  Card,
  CardTitle,
  Status,
  ActionLink,
  PrivacyNote,
} from './SettingsPage.styles';

export function SettingsPage() {
  const tracksCount = useLocalLibraryStore((state) => state.tracks.length);
  const playlistsCount = useLocalLibraryStore((state) => state.playlists.length);
  const connectionStatus = useSpotifyStore((state) => state.connectionStatus);
  const isSpotifyConfigured = useSpotifyStore((state) => state.isConfigured);
  const profile = useSpotifyStore((state) => state.profile);
  const isConnected = connectionStatus === 'connected';

  return (
    <Page>
      <Heading>
        <h1>Configuración</h1>
        <p>Estado de tus fuentes y dónde se guardan tus datos.</p>
      </Heading>

      <Cards>
        <Card aria-labelledby="local-storage-title">
          <CardTitle>
            <Database size={19} aria-hidden="true" />
            <h2 id="local-storage-title">Biblioteca local</h2>
          </CardTitle>
          <Status $connected={tracksCount > 0}>
            {tracksCount} canciones · {playlistsCount} playlists
          </Status>
          <p>Tu música importada se conserva en el almacenamiento de este navegador.</p>
          <ActionLink to="/local">
            Administrar música local
            <ArrowUpRight size={15} aria-hidden="true" />
          </ActionLink>
        </Card>

        <Card aria-labelledby="spotify-status-title">
          <CardTitle>
            <Wifi size={19} aria-hidden="true" />
            <h2 id="spotify-status-title">Spotify</h2>
          </CardTitle>
          <Status $connected={isConnected}>
            {!isSpotifyConfigured
              ? 'Falta configurar la aplicación'
              : isConnected
                ? `Conectado${profile?.display_name ? ` como ${profile.display_name}` : ''}`
                : 'No conectado'}
          </Status>
          <p>La reproducción mediante Spotify Web Playback requiere una cuenta Premium.</p>
          <ActionLink to="/spotify">
            {isConnected ? 'Administrar conexión' : 'Abrir Spotify'}
            <ArrowUpRight size={15} aria-hidden="true" />
          </ActionLink>
        </Card>

        <PwaInstallCard />
      </Cards>

      <PrivacyNote>
        <ShieldCheck size={17} aria-hidden="true" />
        {' '}Los archivos locales se procesan y guardan en este dispositivo; no se sincronizan entre navegadores.
        Puedes quitar canciones desde Música local. Desconectar Spotify elimina la sesión guardada en esta pestaña.
      </PrivacyNote>
    </Page>
  );
}
