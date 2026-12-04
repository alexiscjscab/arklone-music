import { Library } from 'lucide-react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { SettingsPage } from '../pages/SettingsPage';
import { PlaylistDetailPage } from '../pages/PlaylistDetailPage';
import { LocalLibraryPage } from '../pages/LocalLibraryPage';
import { LibraryPage } from '../pages/LibraryPage';
import { DashboardPage } from '../pages/DashboardPage';
import { PlaylistsPage } from '../pages/PlaylistsPage';
import { SectionPage } from '../pages/SectionPage';
import { SpotifyPage } from '../pages/SpotifyPage';
import { PwaInstallProvider } from '../features/pwa/PwaInstallContext';

export default function App() {
  return (
    <BrowserRouter>
      <PwaInstallProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/playlists" element={<PlaylistsPage />} />
            <Route path="/playlists/:playlistId" element={<PlaylistDetailPage />} />
            <Route path="/local" element={<LocalLibraryPage />} />
            <Route path="/spotify" element={<SpotifyPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route
              path="*"
              element={
                <SectionPage
                  title="Página no encontrada"
                  description="La ruta solicitada no existe."
                  icon={Library}
                />
              }
            />
          </Routes>
        </AppShell>
      </PwaInstallProvider>
    </BrowserRouter>
  );
}
