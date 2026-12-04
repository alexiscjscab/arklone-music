import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PwaInstallCard } from './PwaInstallCard';
import { PwaInstallProvider } from './PwaInstallContext';

function renderInstallCard() {
  return render(
    <PwaInstallProvider>
      <PwaInstallCard />
    </PwaInstallProvider>,
  );
}

describe('PwaInstallCard', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('prompts installation when the browser supports it', async () => {
    const prompt = vi.fn().mockResolvedValue(undefined);
    const installEvent = Object.assign(new Event('beforeinstallprompt'), {
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted' as const, platform: 'web' }),
    });

    renderInstallCard();
    window.dispatchEvent(installEvent);

    fireEvent.click(await screen.findByRole('button', { name: /instalar aplicación/i }));

    await waitFor(() => {
      expect(prompt).toHaveBeenCalledOnce();
    });
    expect(await screen.findByText('Se inició la instalación de ARKLONE MUSIC.')).toBeTruthy();
  });

  it('shows the iOS home screen steps when no install prompt is available', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
    );

    renderInstallCard();

    expect(screen.getByText('Abre este sitio en Safari.')).toBeTruthy();
    expect(screen.getByText(/Agregar a pantalla de inicio/)).toBeTruthy();
  });
});
