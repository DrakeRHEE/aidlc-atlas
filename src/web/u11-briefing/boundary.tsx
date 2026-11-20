// U32 lazy places of the briefing slots (C59; NFR8.321, NFR6.324; performance-design.md
// section 6, reliability-design.md section 1). Only these wrappers, the three entry messages and
// the registration are in the entry bundle; the anomaly parts load with a fixed import() into
// the `anomalies` chunk the first time a place is drawn. U33: the two briefing places load the
// `briefing` chunk instead (it draws the anomaly list while briefings are off and imports the
// `anomalies` chunk); the entry texts stay the three u11.anomalies.* ones. Each place is its own
// U30 LazyPlace (its own error boundary): a chunk or drawing failure shows the failure text and
// [다시 시도] in that place only, and the rest of the screen stays.
import type { ComponentType } from 'react';
import { LazyPlace } from '../app-shell/LazyPlace.tsx';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';

/** What the lazy parts receive: the scope of the place (C59 context). */
export interface BriefingPartProps {
  readonly scope: { readonly spaceKey: string } | { readonly intentKey: string } | null;
}

type PartModule = Promise<{ default: ComponentType<BriefingPartProps> }>;

// U33 (performance-design.md section 6): the two briefing places load the briefing chunk, which
// draws the anomaly list while briefings are off; the count place keeps the anomalies chunk.
const loadSlot = (): PartModule =>
  import('./briefing/BriefingSlot.tsx').then((m) => ({ default: m.BriefingSlot }));
const loadCount = (): PartModule =>
  import('./AnomalyCount.tsx').then((m) => ({ default: m.AnomalyCount }));

/** One place: the lazy part with the entry texts and the place's test ids (U45: any part). */
function LazyPart<P extends object>(props: {
  readonly load: () => Promise<{ default: ComponentType<P> }>;
  readonly part: P;
}) {
  const t = useT();
  return (
    <LazyPlace
      load={props.load}
      texts={{
        loading: t('u11.anomalies.loading'),
        failed: t('u11.anomalies.failed'),
        retry: t('u11.anomalies.retry'),
      }}
      testIds={{ loading: 'anomaly-place-loading', failed: 'anomaly-place-failed' }}
      errorLog="u11-anomalies-place-failed"
      props={props.part}
    />
  );
}

function BriefingPlace(props: {
  readonly load: () => PartModule;
  readonly scope: BriefingPartProps['scope'];
}) {
  return <LazyPart load={props.load} part={{ scope: props.scope }} />;
}

/** space-detail.briefing: the team's anomaly list (context { spaceKey }). */
export function SpaceBriefingPlace({ context }: SlotProps) {
  const spaceKey = context.spaceKey;
  return <BriefingPlace load={loadSlot} scope={spaceKey ? { spaceKey } : null} />;
}

/** intent-summary.briefing: the intent's anomaly list (context { intentKey }). */
export function IntentBriefingPlace({ context }: SlotProps) {
  const intentKey = context.intentKey;
  return <BriefingPlace load={loadSlot} scope={intentKey ? { intentKey } : null} />;
}

/** dashboard.lead-anomalies: the organization's count line (context {}). */
export function DashboardAnomaliesPlace() {
  return <BriefingPlace load={loadCount} scope={null} />;
}

// U43 (C59, BR435.1, BR435.4): the team status cards load with the `anomalies` chunk too.
const loadTeamStatus = (): PartModule =>
  import('./anomalies/TeamStatus.tsx').then((m) => ({ default: m.TeamStatus }));

/** dashboard.team-status: every space's team status card (context {}). */
export function DashboardTeamStatusPlace() {
  return <BriefingPlace load={loadTeamStatus} scope={null} />;
}

// U44 (C59, BR446.1; NFR8.441): the org briefing line loads with the `briefing` chunk, through the
// same module as the briefing places (no chunk of its own).
const loadOrgLine = (): PartModule =>
  import('./briefing/BriefingSlot.tsx').then((m) => ({ default: m.OrgBriefingLine }));

/** dashboard.org-briefing: the organization briefing line under the lead sentence (context {}). */
export function DashboardOrgBriefingPlace() {
  return <BriefingPlace load={loadOrgLine} scope={null} />;
}

/** U45 (BR454.1, ADR-U45-1): what the report section receives. */
export interface ReportPartProps {
  readonly onSection?: SlotProps['onSection'];
  /** The report period's time zone (C59 context timeZone). */
  readonly timeZone: string;
}

// U45 (C59, BR451.1; NFR8.452, PD-6): the report section loads its own `briefing-report` chunk.
const loadReport = (): Promise<{ default: ComponentType<ReportPartProps> }> =>
  import('./report/ReportBriefingSection.tsx');

/** reports.org-briefing: the org briefing section at the bottom of the report area. */
export function ReportOrgBriefingPlace({ context, onSection }: SlotProps) {
  return <LazyPart load={loadReport} part={{ onSection, timeZone: context.timeZone ?? 'UTC' }} />;
}
