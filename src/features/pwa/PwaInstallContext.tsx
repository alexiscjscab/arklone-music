import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

type PwaInstallContextValue = {
  installPrompt: InstallPromptEvent | null;
  installed: boolean;
  message: string;
  installApp: () => Promise<void>;
};

const PwaInstallContext = createContext<PwaInstallContextValue | null>(null);

function isAppInstalled() {
  const isStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const isIosStandalone =
    'standalone' in navigator &&
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  return isStandalone || isIosStandalone;
}

export function PwaInstallProvider({ children }: PropsWithChildren) {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(isAppInstalled);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setMessage('ARKLONE MUSIC ya está instalada en este dispositivo.');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const installApp = async () => {
    if (!installPrompt) return;

    try {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      setMessage(
        outcome === 'accepted'
          ? 'Se inició la instalación de ARKLONE MUSIC.'
          : 'La instalación se canceló. Puedes intentarlo de nuevo desde el menú del navegador.',
      );
    } catch {
      setMessage('No se pudo iniciar la instalación. Prueba desde el menú del navegador.');
    } finally {
      setInstallPrompt(null);
    }
  };

  return (
    <PwaInstallContext.Provider value={{ installPrompt, installed, message, installApp }}>
      {children}
    </PwaInstallContext.Provider>
  );
}

export function usePwaInstall() {
  const context = useContext(PwaInstallContext);
  if (!context) {
    throw new Error('usePwaInstall debe usarse dentro de PwaInstallProvider.');
  }
  return context;
}
