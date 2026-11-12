// U4 registration (C13): the intent detail ('/intents/:intentKey') and the decision search
// ('/decisions') with its menu item, the u4.* messages, and the eleven number slots U4 fills
// (BR33.5): dashboard.card.elapsed, dashboard.card.decisions, dashboard.recentDecisions,
// project.summary.elapsed, space.intentList.elapsed, space.intentList.participants,
// intent.detail.timeline, intent.detail.graph, intent.detail.feed, intent.detail.outputs and
// search.footer.decisionSearch. U11 (BR85): intent.detail.timeline is the horizontal Gantt now
// (its [표로 보기] holds the stage table of before). U37 (NFR8.372): intent.detail.graph is the
// lazy place of the decision graph.
import type { UnitRegistration } from '../app-shell/registry.ts';
import { DecisionSearchPage } from './DecisionSearchPage.tsx';
import { DecisionFeed } from './feed/DecisionFeed.tsx';
import { LazyDecisionGraph } from './graph/LazyDecisionGraph.tsx';
import { IntentDetailPage } from './IntentDetailPage.tsx';
import { U4_MESSAGES } from './messages.ts';
import { StageOutputs } from './outputs/StageOutputs.tsx';
import { DECISIONS_PATH, INTENT_DETAIL_ROUTE } from './paths.ts';
import {
  DashboardDecisions,
  DashboardElapsed,
  IntentElapsedCell,
  IntentParticipantsCell,
  ProjectElapsed,
  RecentDecisions,
  SearchFooter,
} from './slots/NumberSlots.tsx';
import { GanttTimeline } from './timeline/GanttTimeline.tsx';
import './u4.css';

const registration: UnitRegistration = {
  unit: 'u4-decisions-time',
  routes: [
    // U14 (BR99.2): the document title names the detail "<intent> · 인텐트 — AIDLC Atlas".
    { path: INTENT_DETAIL_ROUTE, component: IntentDetailPage, titleKey: 'u4.title.intent' },
    { path: DECISIONS_PATH, component: DecisionSearchPage },
  ],
  menu: [{ textKey: 'u4.menu.decisions', href: DECISIONS_PATH, order: 35 }],
  messages: U4_MESSAGES,
  slots: {
    'dashboard.card.elapsed': DashboardElapsed,
    'dashboard.card.decisions': DashboardDecisions,
    'dashboard.recentDecisions': RecentDecisions,
    'project.summary.elapsed': ProjectElapsed,
    'space.intentList.elapsed': IntentElapsedCell,
    'space.intentList.participants': IntentParticipantsCell,
    'intent.detail.timeline': GanttTimeline,
    // U37 (NFR8.372): the graph loads in its own lazy `decision-graph` chunk.
    'intent.detail.graph': LazyDecisionGraph,
    'intent.detail.feed': DecisionFeed,
    'intent.detail.outputs': StageOutputs,
    'search.footer.decisionSearch': SearchFooter,
  },
};

export default registration;
