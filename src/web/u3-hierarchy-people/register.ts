// U3 registration (C13): the dashboard becomes the first screen ('/'); project and team
// details, the filtered intent list, people and organization assignments; menu items
// (dashboard, intents, people - the explorer stays U1's at '/explore', settings U2's);
// the top-bar search; u3.* messages in Korean and English.
import type { UnitRegistration } from '../app-shell/registry.ts';
import { DashboardPage } from './Dashboard.tsx';
import { IntentListPage } from './IntentListPage.tsx';
import { U3_MESSAGES } from './messages.ts';
import { OrgAssignmentsPage } from './OrgAssignmentsPage.tsx';
import {
  DASHBOARD_PATH,
  INTENTS_PATH,
  ORG_ASSIGNMENTS_PATH,
  PEOPLE_PATH,
  PROJECT_ROUTE,
  SPACE_ROUTE,
} from './paths.ts';
import { PeoplePage } from './PeoplePage.tsx';
import { ProjectDetailPage } from './ProjectDetailPage.tsx';
import { SearchBox } from './SearchBox.tsx';
import { SpaceDetailPage } from './SpaceDetailPage.tsx';

const registration: UnitRegistration = {
  unit: 'u3-hierarchy-people',
  routes: [
    { path: DASHBOARD_PATH, component: DashboardPage },
    // U14 (BR99.2): screen names of the routes without a menu item of their own.
    { path: PROJECT_ROUTE, component: ProjectDetailPage, titleKey: 'u3.title.project' },
    { path: SPACE_ROUTE, component: SpaceDetailPage, titleKey: 'u3.title.space' },
    { path: INTENTS_PATH, component: IntentListPage },
    { path: PEOPLE_PATH, component: PeoplePage },
    { path: ORG_ASSIGNMENTS_PATH, component: OrgAssignmentsPage, titleKey: 'u3.crumb.orgs' },
  ],
  menu: [
    { textKey: 'u3.menu.dashboard', href: DASHBOARD_PATH, order: 10 },
    { textKey: 'u3.menu.intents', href: INTENTS_PATH, order: 30 },
    { textKey: 'u3.menu.people', href: PEOPLE_PATH, order: 40 },
  ],
  messages: U3_MESSAGES,
  topBar: SearchBox,
  // U14 (BR99.1): the search comes first in the top bar.
  topBarOrder: 10,
};

export default registration;
