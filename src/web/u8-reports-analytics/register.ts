// U8 registration (C13): the report screen ('/reports') with its menu item "보고", the u8.*
// messages and the export failure notices. The role first screens of U7 stay as they are
// (the reports open from the menu). U12 (C26): the dashboard hero number slot.
import type { UnitRegistration } from '../app-shell/registry.ts';
import { useExportNotices } from './export-notices.tsx';
import { HeroSlot } from './HeroSlot.tsx';
import { U8_MESSAGES } from './messages.ts';
import { REPORTS_PATH } from './paths.ts';
import { ReportsPage } from './ReportsPage.tsx';

const registration: UnitRegistration = {
  unit: 'u8-reports-analytics',
  routes: [{ path: REPORTS_PATH, component: ReportsPage }],
  menu: [{ textKey: 'u8.menu.reports', href: REPORTS_PATH, order: 38 }],
  messages: U8_MESSAGES,
  useNotices: useExportNotices,
  slots: { 'dashboard.hero': HeroSlot },
};

export default registration;
