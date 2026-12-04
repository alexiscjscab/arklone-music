import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useLocalLibraryStore } from '../features/local-library/store/localLibraryStore';
import { useSpotifyStore } from '../features/spotify/store/spotifyStore';
import { PwaInstallProvider } from '../features/pwa/PwaInstallContext';
import { SettingsPage } from './SettingsPage';

function renderSettingsPage() {
  return render(
    <MemoryRouter>
      <PwaInstallProvider>
        <SettingsPage />
      </PwaInstallProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  useLocalLibraryStore.setState({ tracks: [], playlists: [] });
  useSpotifyStore.setState({
    isConfigured: false,
    connectionStatus: 'disconnected',
    profile: null,
  });
});

afterEach(cleanup);

describe('SettingsPage', () => {
  it('explains local storage and offers Spotify setup when disconnected', () => {
    renderSettingsPage();

    expect(screen.getByText('0 canciones · 0 playlists')).toBeTruthy();
    expect(screen.getByText(/no se sincronizan entre navegadores/)).toBeTruthy();
    expect(screen.getByText('Falta configurar la aplicación')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Abrir Spotify/ })).toBeTruthy();
  });

  it('shows the connected Spotify profile and management link', () => {
    useSpotifyStore.setState({
      isConfigured: true,
      connectionStatus: 'connected',
      profile: {
        id: 'listener',
        display_name: 'Lautaro',
        images: [],
        external_urls: { spotify: 'https://open.spotify.com/user/listener' },
      },
    });

    renderSettingsPage();

    expect(screen.getByText('Conectado como Lautaro')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Administrar conexión/ })).toBeTruthy();
  });
});
