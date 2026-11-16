// U7 registration (C13): the top-bar control ([▶ 시연 시작]) and, U39, the sample notice info
// button (topBarItems), the demo guide split panel,
// the guide provider (state that outlives route changes), the sample mode notice, the
// project.header.badges slot and the u7.* messages. No route and no menu item: the guide
// never changes what the menu offers. U19 (BR121, BR122): the split panel registration names
// its owner id, its availability (the tour runs) and its switch label; the role select is gone.
import type { UnitRegistration } from '../app-shell/registry.ts';
import { GuidePanel } from './GuidePanel.tsx';
import { GuideProvider, GUIDE_PANEL_OWNER, useGuideRunning } from './guide-state.tsx';
import { U7_MESSAGES } from './messages.ts';
import { SampleInfoButton } from './SampleInfoButton.tsx';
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
  // U14 (BR99.1): [▶ 시연 시작] stays last in the top bar.
  topBarOrder: 30,
  // U39 (BR392.2): the sample notice info button right after the shell's data mode text (15).
  topBarItems: [{ id: 'sample-info', component: SampleInfoButton, order: 16 }],
  splitPanel: {
    id: GUIDE_PANEL_OWNER,
    component: GuidePanel,
    header: 'u7.panel.header',
    useAvailable: useGuideRunning,
    switchLabel: 'u7.panel.switchToGuide',
  },
  provider: GuideProvider,
  useNotices: useSampleNotice,
  slots: {
    'project.header.badges': SelfRepoBadge,
    // U12 (C26): [시연 시작] of the dashboard onboarding card.
    'dashboard.onboarding.demo': DemoStartButton,
  },
};

export default registration;
