// U9 registration (C13, C26; logical-components.md section 2; NFR10.31): the number slots
// intent.detail.trace (the trace tab) and intent.detail.traceSummary (the summary tab line), the
// route /trace with its menu item "추적" (order 36) and the u9.* messages. Only these small
// wrappers and the messages are in the entry bundle; the tab, the line and the list page load
// with import() (lazy) the first time they are drawn.
import Spinner from '@cloudscape-design/components/spinner';
import { createElement, lazy, Suspense, type ComponentType } from 'react';
import type { SlotProps, UnitRegistration } from '../app-shell/registry.ts';
import { U9_MESSAGES } from './messages.ts';

const TRACE_PATH = '/trace';

const LazyTab = lazy(() => import('./TraceTab.tsx').then((m) => ({ default: m.TraceTab })));
const LazySummary = lazy(() =>
  import('./TraceSummaryLine.tsx').then((m) => ({ default: m.TraceSummaryLine })),
);
const LazyList = lazy(() =>
  import('./TraceListPage.tsx').then((m) => ({ default: m.TraceListPage })),
);

function suspended<P extends object>(Inner: ComponentType<P>): ComponentType<P> {
  const Wrapped = (props: P) =>
    createElement(Suspense, { fallback: createElement(Spinner) }, createElement(Inner, props));
  return Wrapped;
}

const TraceTabSlot = suspended<SlotProps>(LazyTab);
const TraceSummarySlot = suspended<SlotProps>(LazySummary);
const TraceListRoute = suspended<object>(LazyList);

const registration: UnitRegistration = {
  unit: 'u9-traceability',
  routes: [{ path: TRACE_PATH, component: TraceListRoute }],
  menu: [{ textKey: 'u9.menu.trace', href: TRACE_PATH, order: 36 }],
  messages: U9_MESSAGES,
  slots: {
    'intent.detail.trace': TraceTabSlot,
    'intent.detail.traceSummary': TraceSummarySlot,
  },
};

export default registration;
