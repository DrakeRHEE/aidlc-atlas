// U11 summary tab (BR84.2, BR84.3, BR84.5, BR84.6, US5.1): the key numbers - elapsed and wait
// (C12 intentTotal over the finished runs, data-testid u4-summary / u4-summary-value kept), the
// cost slot intent.detail.cost (U5), people's decisions (the shared isHumanDecision) and
// participants (distinct people with a decision point, unresolved ones named apart, the server
// U4 rule), drawn with the same { intentKey } context as before. Without audit entries the time
// and decision numbers say "시간 정보 없음".
// U40 (BR402.1-BR402.7, US9.4): ONE KPI row - elapsed · wait · [cost] · people's decisions ·
// [leverage] · [trace] - on a Cloudscape text grid that keeps every cell at least 160 px wide
// (six cells on one line at 1440 px, wrapping below). The number of cells comes from the
// registrations, never from the answers, so the row keeps its cells and widths while the slots
// load. Every cell is the metric-size MetricCard with a two-line secondary place, so the row
// keeps one height in every state. Participants are the decisions cell's secondary line. The
// three slot cells (U5, U10, U9) draw their own cell shapes; this folder never imports them.
// Under the row the U10 line place intent-summary.extra-line (the scale line) and the U6
// version place follow.
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useMemo, type ReactNode } from 'react';
import { UNRESOLVED_PERSON_PREFIX, type DecisionEvent } from '../../shared/contracts/index.ts';
import { intentTotal, isHumanDecision } from '../../shared/time-rules/index.ts';
import { useT, type Translate } from '../app-shell/messages.ts';
import { MetricCard } from '../app-shell/visual/index.ts';
import { NumberSlot, useFilledSlots, type SlotId } from '../u3-hierarchy-people/slots.tsx';
import { useDetail } from './detail-context.tsx';
import { hoursParts } from './format.ts';

/** The three KPI cells filled by other units, in their row order (BR402.1). */
const KPI_SLOTS: readonly SlotId[] = [
  'intent.detail.cost',
  'intent.detail.leverage',
  'intent.detail.traceSummary',
];

export interface PeopleNumbers {
  readonly humanDecisions: number;
  readonly participants: number;
  readonly unresolved: number;
}

/** BR84.5: people's decisions and participants of one intent's events. */
export function peopleNumbers(events: readonly DecisionEvent[]): PeopleNumbers {
  let humanDecisions = 0;
  const people = new Set<string>();
  for (const e of events) {
    if (isHumanDecision(e)) humanDecisions += 1;
    if (e.actorKind === 'human' && e.letter !== null) people.add(e.personKey);
  }
  let unresolved = 0;
  for (const key of people) if (key.startsWith(UNRESOLVED_PERSON_PREFIX)) unresolved += 1;
  return { humanDecisions, participants: people.size, unresolved };
}

/** BR402.2: "참여자 2명", or "참여자 2명 (미확인 1)" with unresolved people. */
function participantsText(t: Translate, numbers: PeopleNumbers): string {
  return numbers.unresolved > 0
    ? t('u4.summary.participantsLineUnresolved', {
        count: numbers.participants,
        unresolved: numbers.unresolved,
      })
    : t('u4.summary.participantsLine', { count: numbers.participants });
}

/** One KPI cell of this unit: label, metric number (+ unit) and a two-line secondary place. */
function Cell(props: {
  label: string;
  value: string;
  unit?: string | undefined;
  secondary?: ReactNode;
  valueId: string;
  secondaryId?: string;
}) {
  return (
    <MetricCard
      label={props.label}
      value={props.value}
      {...(props.unit === undefined ? {} : { unit: props.unit })}
      secondary={props.secondary}
      numberSize="metric"
      secondaryLines={2}
      testids={{
        value: props.valueId,
        ...(props.secondaryId === undefined ? {} : { secondary: props.secondaryId }),
      }}
    />
  );
}

export function SummaryNumbers() {
  const t = useT();
  const detail = useDetail();
  const filled = useFilledSlots(KPI_SLOTS);
  const total = useMemo(() => (detail ? intentTotal(detail.runs, detail.now) : null), [detail]);
  const numbers = useMemo(() => (detail ? peopleNumbers(detail.events) : null), [detail]);
  if (!detail || !total || !numbers) return null;
  const context = { intentKey: detail.intentKey };
  const audit = detail.hasAudit;
  const none = t('u4.hours.none');
  const dash = t('u4.dash');
  const elapsed = hoursParts(t, total.elapsedHours);
  const wait = hoursParts(t, total.waitHours);
  const slot = (id: SlotId) =>
    filled.includes(id) ? <NumberSlot key={id} id={id} context={context} /> : null;
  // BR402.7: without audit entries the number is "—" and the reason the secondary line.
  return (
    <div data-testid="u4-summary">
      <Container>
        <ColumnLayout columns={3 + filled.length} minColumnWidth={160} variant="text-grid">
          <Cell
            label={t('u4.summary.title')}
            value={audit ? elapsed.value : dash}
            unit={audit ? elapsed.unit : undefined}
            secondary={audit ? t('u4.summary.note') : none}
            valueId="u4-summary-value"
          />
          <Cell
            label={t('u4.summary.wait')}
            value={audit ? wait.value : dash}
            unit={audit ? wait.unit : undefined}
            secondary={audit ? undefined : none}
            valueId="u4-summary-wait"
          />
          {slot('intent.detail.cost')}
          <Cell
            label={t('u4.summary.human')}
            value={audit ? t('u4.summary.humanValue', { count: numbers.humanDecisions }) : dash}
            secondary={audit ? participantsText(t, numbers) : none}
            valueId="u4-summary-human"
            secondaryId="u4-summary-participants"
          />
          {slot('intent.detail.leverage')}
          {slot('intent.detail.traceSummary')}
        </ColumnLayout>
      </Container>
    </div>
  );
}

export function SummaryTab() {
  const detail = useDetail();
  if (!detail) return null;
  const context = { intentKey: detail.intentKey };
  return (
    <SpaceBetween size="l">
      {/* U32 (C59): the intent's anomalies at the top of the summary tab. */}
      <NumberSlot id="intent-summary.briefing" context={context} />
      <SummaryNumbers />
      <NumberSlot id="intent-summary.extra-line" context={context} />
      <NumberSlot id="intent.detail.version" context={context} />
    </SpaceBetween>
  );
}
