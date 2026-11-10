// U24 registration of the value screens (C13, C42; BR225.3, BR228.2; NFR10.241): the four
// C42 places this unit fills - dashboard.lead (block), dashboard.right-column (card list:
// assurance order 10, savings order 20; the slot owner puts its organization table last),
// intent-summary.extra-line and dashboard.detailed.scale-row (lines) - and the u10.value.*
// messages. No route and no menu item. Only the place wrappers (boundary.tsx) and the messages
// are in the entry bundle; every part loads lazily into the `value-insights` chunk. The slot
// owners (web-u3, web-u4) never import this folder (ADR-002); the shell gathers this file.
import type { UnitRegistration } from '../app-shell/registry.ts';
import {
  AssurancePlace,
  LeadPlace,
  LeverageLinePlace,
  SavingsPlace,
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
    'intent-summary.extra-line': LeverageLinePlace,
    'dashboard.detailed.scale-row': ScaleRowPlace,
  },
  slotLists: {
    'dashboard.right-column': [
      { order: 10, component: AssurancePlace },
      { order: 20, component: SavingsPlace },
    ],
  },
};

export default registration;
