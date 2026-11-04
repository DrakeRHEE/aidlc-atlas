// U1 registration (C13): routes, menu items and messages the app shell gathers.
import type { UnitRegistration } from '../app-shell/registry.ts';
import { ExplorerPage } from './ExplorerPage.tsx';
import { U1_MESSAGES } from './messages.ts';
import { EXPLORER_PATH } from './scope.ts';

// U3: the dashboard is the first screen ('/'), so the explorer lives at '/explore'.
const registration: UnitRegistration = {
  unit: 'u1-walking-skeleton',
  routes: [{ path: EXPLORER_PATH, component: ExplorerPage }],
  menu: [{ textKey: 'u1.menu.explorer', href: EXPLORER_PATH, order: 20 }],
  messages: U1_MESSAGES,
};

export default registration;
