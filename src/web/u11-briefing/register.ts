// U32 registration of the briefing places (C13, C59; BR326.1; NFR8.321): the three C59 places
// this unit fills - space-detail.briefing and intent-summary.briefing (the anomaly list with the
// enable link) and dashboard.lead-anomalies (the organization's count line) - and the three
// entry messages. No route and no menu item. Only the place wrappers (boundary.tsx) and the
// messages are in the entry bundle; the parts load lazily into the `anomalies` chunk. The slot
// owners (web-u3, web-u4) never import this folder (ADR-007, u11WebWhole); the shell gathers it.
import type { UnitRegistration } from '../app-shell/registry.ts';
import { DashboardAnomaliesPlace, IntentBriefingPlace, SpaceBriefingPlace } from './boundary.tsx';
import { U11_MESSAGES } from './messages.ts';

const registration: UnitRegistration = {
  unit: 'u11-briefing',
  routes: [],
  menu: [],
  messages: U11_MESSAGES,
  slots: {
    'space-detail.briefing': SpaceBriefingPlace,
    'intent-summary.briefing': IntentBriefingPlace,
    'dashboard.lead-anomalies': DashboardAnomaliesPlace,
  },
};

export default registration;
