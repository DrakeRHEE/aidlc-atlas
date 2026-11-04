// Browser entry: global Cloudscape styles, unit registrations, then the app shell.
import '@cloudscape-design/global-styles/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app-shell/App.tsx';
import { loadRegistrations } from './app-shell/registry.ts';

const container = document.getElementById('root');
if (!container) throw new Error('AIDLC Atlas: the #root element is missing from index.html');

createRoot(container).render(
  <StrictMode>
    <App registrations={loadRegistrations()} />
  </StrictMode>,
);
