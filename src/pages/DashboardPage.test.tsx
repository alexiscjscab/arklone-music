import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { PwaInstallProvider } from '../features/pwa/PwaInstallContext';
import { DashboardPage } from './DashboardPage';

afterEach(cleanup);

describe('DashboardPage', () => {
  it('offers the PWA installation on the home page', () => {
    render(
      <MemoryRouter>
        <PwaInstallProvider>
          <DashboardPage />
        </PwaInstallProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('region', { name: /ARKLONE en tu celular/ })).toBeTruthy();
    expect(screen.getByAltText('ARKLONE MUSIC')).toBeTruthy();
  });
});
