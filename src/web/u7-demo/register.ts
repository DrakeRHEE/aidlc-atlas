// U7 registration (C13): the top-bar controls ([▶ 시연 시작], role), the demo guide split panel,
// the guide provider (state that outlives route changes), the sample mode notice, the
// project.header.badges slot and the u7.* messages. No route and no menu item: the role and the
// guide never change what the menu offers (BR57.2).
import type { UnitRegistration } from '../app-shell/registry.ts';
import { GuidePanel } from './GuidePanel.tsx';
import { GuideProvider } from './guide-state.tsx';
import { U7_MESSAGES } from './messages.ts';
import { useSampleNotice } from './SampleNotice.tsx';
import { DemoStartButton } from './slots/DemoStartButton.tsx';
import { SelfRepoBadge } from './slots/SelfRepoBadge.tsx';
import { U7TopBar } from './TopBarControls.tsx';

const registration: UnitRegistration = {
  unit: 'u7-demo',
  routes: [],
  menu: [],
  messages: U7_MESSAGES,
  topBar: U7TopBar,
  // U14 (BR99.1): [▶ 시연 시작] and the role stay last in the top bar.
  topBarOrder: 30,
  splitPanel: { component: GuidePanel, header: 'u7.panel.header' },
  provider: GuideProvider,
  useNotices: useSampleNotice,
  slots: {
    'project.header.badges': SelfRepoBadge,
    // U12 (C26): [시연 시작] of the dashboard onboarding card.
    'dashboard.onboarding.demo': DemoStartButton,
  },
};

export default registration;
