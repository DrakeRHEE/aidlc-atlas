// U11 summary tab (BR84.2, BR84.3, BR84.5, BR84.6, US5.1): the key numbers - elapsed and wait
// as before (C12 intentTotal over the finished runs, data-testid u4-summary / u4-summary-value
// kept), the cost slot intent.detail.cost (U5), people's decisions (the shared isHumanDecision)
// and participants (distinct people with a decision point, unresolved ones named apart, the
// server U4 rule) - then the slots intent.detail.traceSummary (U9) and intent.detail.version
// (U6), drawn with the same { intentKey } context as before. Without audit entries the time
// and decision numbers say "시간 정보 없음".
// U24 (BR226.1, C42): right under those numbers the line place intent-summary.extra-line, drawn
// with the same { intentKey } context (the value screens fill it with the leverage line; this
// folder never imports them). The numbers above stay as they are.
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useMemo } from 'react';
import { UNRESOLVED_PERSON_PREFIX, type DecisionEvent } from '../../shared/contracts/index.ts';
import { intentTotal, isHumanDecision } from '../../shared/time-rules/index.ts';
import { useT, type Translate } from '../app-shell/messages.ts';
import { MetricCard } from '../app-shell/visual/index.ts';
import { NumberSlot, useFilledSlots } from '../u3-hierarchy-people/slots.tsx';
import { useDetail } from './detail-context.tsx';
import { elapsedText } from './format.ts';

const COST_SLOT = ['intent.detail.cost'] as const;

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

function participantsText(t: Translate, numbers: PeopleNumbers): string {
  return numbers.unresolved > 0
    ? t('u4.summary.participantsUnresolved', {
        count: numbers.participants,
        unresolved: numbers.unresolved,
      })
    : t('u4.summary.participantsValue', { count: numbers.participants });
}

export function SummaryNumbers() {
  const t = useT();
  const detail = useDetail();
  const hasCost = useFilledSlots(COST_SLOT).length > 0;
  const total = useMemo(() => (detail ? intentTotal(detail.runs, detail.now) : null), [detail]);
  const numbers = useMemo(() => (detail ? peopleNumbers(detail.events) : null), [detail]);
  if (!detail || !total || !numbers) return null;
  const none = t('u4.hours.none');
  // U14 (BR103.1): every number is the shared card (label / number / secondary); the test ids
  // stay on the values.
  const cards = [
    <MetricCard
      key="elapsed"
      label={t('u4.summary.title')}
      value={detail.hasAudit ? elapsedText(t, total.elapsedHours, total.waitHours) : none}
      secondary={t('u4.summary.note')}
      testids={{ value: 'u4-summary-value' }}
    />,
  ];
  if (hasCost) {
    cards.push(
      <MetricCard
        key="cost"
        label={t('u4.summary.cost')}
        value={<NumberSlot id="intent.detail.cost" context={{ intentKey: detail.intentKey }} />}
      />,
    );
  }
  cards.push(
    <MetricCard
      key="human"
      label={t('u4.summary.human')}
      value={detail.hasAudit ? t('u4.summary.humanValue', { count: numbers.humanDecisions }) : none}
      testids={{ value: 'u4-summary-human' }}
    />,
    <MetricCard
      key="participants"
      label={t('u4.summary.participants')}
      value={detail.hasAudit ? participantsText(t, numbers) : none}
      testids={{ value: 'u4-summary-participants' }}
    />,
  );
  return (
    <div data-testid="u4-summary">
      <Container>
        <ColumnLayout columns={cards.length === 4 ? 4 : 3} variant="text-grid">
          {cards}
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
      <NumberSlot id="intent.detail.traceSummary" context={context} />
      <NumberSlot id="intent.detail.version" context={context} />
    </SpaceBetween>
  );
}
