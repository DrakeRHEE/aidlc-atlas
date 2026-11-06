// U2 registration (C13): the settings route and menu item, the top-bar controls, the shell
// notices and the u2.* messages in Korean and English.
import type { UnitRegistration } from '../app-shell/registry.ts';
import { U2_MESSAGES } from './messages.ts';
import { useU2Notices } from './notices.tsx';
import { SettingsPage } from './SettingsPage.tsx';
import { U2TopBar } from './TopBar.tsx';

const registration: UnitRegistration = {
  unit: 'u2-ingestion',
  routes: [{ path: '/settings', component: SettingsPage }],
  menu: [{ textKey: 'u2.menu.settings', href: '/settings' }],
  messages: U2_MESSAGES,
  topBar: U2TopBar,
  // U14 (BR99.1): after the search and the data mode text.
  topBarOrder: 20,
  useNotices: useU2Notices,
};

export default registration;
