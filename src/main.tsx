import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import logoUrl from './asset/logo.png';
import logoTabUrl from './asset/logotab.png';

const favicon =
  (document.querySelector("link[rel*='icon']") as HTMLLinkElement) ||
  document.createElement('link');
favicon.rel = 'icon';
favicon.type = 'image/png';
favicon.href = logoTabUrl;
document.head.appendChild(favicon);

const appleIcon =
  (document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement) ||
  document.createElement('link');
appleIcon.rel = 'apple-touch-icon';
appleIcon.href = logoUrl;
document.head.appendChild(appleIcon);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);