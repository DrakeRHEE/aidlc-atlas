// U24 registration of the value screens (C13, C42; BR225.3, BR228.2; NFR10.241): the C42 places
// this unit fills - dashboard.lead (block), the two dashboard cards (U39 BR393.4: the earlier
// dashboard.right-column card list split into dashboard.assurance and dashboard.savings),
// intent-summary.extra-line and dashboard.detailed.scale-row (lines) - and the u10.value.*
// messages. No route and no menu item. Only the place wrappers (boundary.tsx) and the messages
// are in the entry bundle; every part loads lazily into the `value-insights` chunk. The slot
// owners (web-u3, web-u4) never import this folder (ADR-002); the shell gathers this file.
import type { UnitRegistration } from '../app-shell/registry.ts';
// U40 (BR402.3 change line, C59 change note): the summary tab's leverage moved into the KPI row
// as the cell intent.detail.leverage; intent-summary.extra-line keeps the scale line under it.
import {
  AssurancePlace,
  LeadPlace,
  LeverageCellPlace,
  SavingsPlace,
  ScaleLinePlace,
  ScaleRowPlace,
} from './boundary.tsx';
import { U10_MESSAGES } from './messages.ts';

const registration: UnitRegistration = {
  unit: 'u10-value-insights',
  routes: [],
  menu: [],
  messages: U10_MESSAGES,
  slots: {
    'dashboard.lead': LeadPlace,
    // U39 (BR393.4, BR396.3): the two cards, each the right cell of one dashboard grid row.
    'dashboard.assurance': AssurancePlace,
    'dashboard.savings': SavingsPlace,
    'intent.detail.leverage': LeverageCellPlace,
    'intent-summary.extra-line': ScaleLinePlace,
    'dashboard.detailed.scale-row': ScaleRowPlace,
  },
};

export default registration;
