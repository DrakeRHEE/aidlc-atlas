// Browser entry: global Cloudscape styles, unit registrations, then the app shell.
// U10 (NFR2.1): the shared semantic colours go into the entry CSS right after Cloudscape's.
import '@cloudscape-design/global-styles/index.css';
import './app-shell/visual/semantic-colors.css';
// U37 (BR371.1): the spacing and type tokens go into the entry CSS beside the colours.
import './app-shell/visual/tokens.css';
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
