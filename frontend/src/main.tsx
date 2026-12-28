import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { WebCooldownProvider } from './hooks/use-web-cooldown';
import { I18nProvider } from './i18n/i18n-context';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <WebCooldownProvider>
        <App />
      </WebCooldownProvider>
    </I18nProvider>
  </StrictMode>,
);
