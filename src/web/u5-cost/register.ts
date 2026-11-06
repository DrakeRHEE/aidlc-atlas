// U5 registration (C13): the cost screen ('/cost') with its menu item "비용", the u5.* messages,
// and the five number slots U5 fills (BR42.1): dashboard.card.cost, project.summary.cost,
// space.intentList.cost and intentList.cost (one cell component with its column header), and -
// U11 (C26, BR84.6) - intent.detail.cost, the cost number of the intent detail summary tab.
import type { UnitRegistration } from '../app-shell/registry.ts';
import { CostPage } from './CostPage.tsx';
import { IntentCost } from './IntentCostSlot.tsx';
import { U5_MESSAGES } from './messages.ts';
import { COST_PATH } from './paths.ts';
import { DashboardCost, IntentCostCell, ProjectCost } from './slots/CostSlots.tsx';

const registration: UnitRegistration = {
  unit: 'u5-cost',
  routes: [{ path: COST_PATH, component: CostPage }],
  menu: [{ textKey: 'u5.menu.cost', href: COST_PATH, order: 36 }],
  messages: U5_MESSAGES,
  slots: {
    'dashboard.card.cost': DashboardCost,
    'project.summary.cost': ProjectCost,
    'space.intentList.cost': IntentCostCell,
    'intentList.cost': IntentCostCell,
    'intent.detail.cost': IntentCost,
  },
};

export default registration;
