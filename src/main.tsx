import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { GlobalStyles } from './styles/GlobalStyles';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('No se encontró el elemento raíz de la aplicación.');
}

createRoot(rootElement).render(
  <StrictMode>
    <GlobalStyles />
    <App />
  </StrictMode>,
);
