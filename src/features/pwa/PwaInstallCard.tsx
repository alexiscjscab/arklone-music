import { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePwaInstall } from './PwaInstallContext';
import {
  Card,
  CardTitle,
  InstallButton,
  Instructions,
  Message,
} from './PwaInstallCard.styles';

function isAppleMobileDevice() {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function PwaInstallCard() {
  const [isAppleDevice] = useState(isAppleMobileDevice);
  const { installPrompt, installed, message, installApp } = usePwaInstall();

  return (
    <Card aria-labelledby="pwa-install-title">
      <CardTitle>
        <Smartphone size={19} aria-hidden="true" />
        <h2 id="pwa-install-title">ARKLONE en tu celular/pc</h2>
      </CardTitle>
      <p>Agrega la aplicación a tu pantalla de inicio para abrirla como una app.</p>

      {installed ? (
        <Message role="status">La aplicación ya está instalada en este dispositivo.</Message>
      ) : installPrompt ? (
        <InstallButton type="button" onClick={() => void installApp()}>
          Instalar aplicación
          <Download size={16} aria-hidden="true" />
        </InstallButton>
      ) : isAppleDevice ? (
        <Instructions>
          <strong>En iPhone o iPad</strong>
          <ol>
            <li>Abre este sitio en Safari.</li>
            <li>Toca Compartir y elige “Agregar a pantalla de inicio”.</li>
          </ol>
        </Instructions>
      ) : (
        <Message>
          Desde el menú del navegador, elige “Instalar aplicación” o “Agregar a pantalla de inicio”.
        </Message>
      )}

      {message && <Message role="status">{message}</Message>}
    </Card>
  );
}
