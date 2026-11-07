// U1 registration (C13): routes, menu items and messages the app shell gathers.
// U19 (BR119.2, BR121): the explorer detail panel joins the shared split panel - available
// while a verified selection exists; the boundary wrapper keeps the panel itself lazy.
// U19 (NFR10.191): the explorer screen loads with import() the first time it is drawn (the U9
// lazy-route way) - the role removal did not offset the master-detail skeleton, and the entry
// limit is the enforced bound. The registration, the shared store (useAvailable) and the panel
// boundary stay in the entry, so the explorer-panel chunk is still reached from the entry.
import Spinner from '@cloudscape-design/components/spinner';
import { createElement, lazy, Suspense, type ComponentType } from 'react';
import type { UnitRegistration } from '../app-shell/registry.ts';
import { useExplorerPanelAvailable, EXPLORER_PANEL_OWNER } from './explorer-panel-state.ts';
import { ExplorerPanelBoundary } from './ExplorerPanelBoundary.tsx';
import { U1_MESSAGES } from './messages.ts';
import { EXPLORER_PATH } from './scope.ts';

const LazyExplorer = lazy(() =>
  import('./ExplorerPage.tsx').then((m) => ({ default: m.ExplorerPage })),
);
const ExplorerRoute: ComponentType = () =>
  createElement(
    Suspense,
    { fallback: createElement(Spinner, { size: 'large' }) },
    createElement(LazyExplorer),
  );

// U3: the dashboard is the first screen ('/'), so the explorer lives at '/explore'.
const registration: UnitRegistration = {
  unit: 'u1-walking-skeleton',
  routes: [{ path: EXPLORER_PATH, component: ExplorerRoute }],
  menu: [{ textKey: 'u1.menu.explorer', href: EXPLORER_PATH, order: 20 }],
  messages: U1_MESSAGES,
  splitPanel: {
    id: EXPLORER_PANEL_OWNER,
    component: ExplorerPanelBoundary,
    header: 'u1.panel.header',
    useAvailable: useExplorerPanelAvailable,
    switchLabel: 'u1.panel.switchToDetail',
  },
};

export default registration;
