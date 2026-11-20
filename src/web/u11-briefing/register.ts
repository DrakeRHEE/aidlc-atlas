// U32 registration of the briefing places (C13, C59; BR326.1; NFR8.321): the three C59 places
// this unit fills - space-detail.briefing and intent-summary.briefing (the anomaly list with the
// enable link) and dashboard.lead-anomalies (the organization's count line) - and the three
// entry messages. No route and no menu item. Only the place wrappers (boundary.tsx) and the
// messages are in the entry bundle; the parts load lazily into the `anomalies` chunk. The slot
// owners (web-u3, web-u4) never import this folder (ADR-007, u11WebWhole); the shell gathers it.
import type { UnitRegistration } from '../app-shell/registry.ts';
import {
  DashboardAnomaliesPlace,
  DashboardOrgBriefingPlace,
  DashboardTeamStatusPlace,
  IntentBriefingPlace,
  ReportOrgBriefingPlace,
  SpaceBriefingPlace,
} from './boundary.tsx';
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
    // U43 (C59, BR439.1): the team status cards at the bottom of the dashboard.
    'dashboard.team-status': DashboardTeamStatusPlace,
    // U44 (C59, BR446.1): the org briefing line under the lead sentence.
    'dashboard.org-briefing': DashboardOrgBriefingPlace,
    // U45 (C59, BR454.1): the org briefing section at the bottom of the report area.
    'reports.org-briefing': ReportOrgBriefingPlace,
  },
};

export default registration;
