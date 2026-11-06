// U11 summary tab (BR84.2, BR84.3, BR84.5, BR84.6, US5.1): the key numbers - elapsed and wait
// as before (C12 intentTotal over the finished runs, data-testid u4-summary / u4-summary-value
// kept), the cost slot intent.detail.cost (U5), people's decisions (the shared isHumanDecision)
// and participants (distinct people with a decision point, unresolved ones named apart, the
// server U4 rule) - then the slots intent.detail.traceSummary (U9) and intent.detail.version
// (U6), drawn with the same { intentKey } context as before. Without audit entries the time
// and decision numbers say "시간 정보 없음".
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import KeyValuePairs, {
  type KeyValuePairsProps,
} from '@cloudscape-design/components/key-value-pairs';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useMemo } from 'react';
import { UNRESOLVED_PERSON_PREFIX, type DecisionEvent } from '../../shared/contracts/index.ts';
import { intentTotal, isHumanDecision } from '../../shared/time-rules/index.ts';
import { useT, type Translate } from '../app-shell/messages.ts';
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
  const items: KeyValuePairsProps.Item[] = [
    {
      label: t('u4.summary.title'),
      value: (
        <SpaceBetween size="xxs">
          <Box variant="awsui-value-large" data-testid="u4-summary-value">
            {detail.hasAudit ? elapsedText(t, total.elapsedHours, total.waitHours) : none}
          </Box>
          <Box variant="small">{t('u4.summary.note')}</Box>
        </SpaceBetween>
      ),
    },
  ];
  if (hasCost) {
    items.push({
      label: t('u4.summary.cost'),
      value: <NumberSlot id="intent.detail.cost" context={{ intentKey: detail.intentKey }} />,
    });
  }
  items.push(
    {
      label: t('u4.summary.human'),
      value: (
        <Box variant="awsui-value-large" data-testid="u4-summary-human">
          {detail.hasAudit ? t('u4.summary.humanValue', { count: numbers.humanDecisions }) : none}
        </Box>
      ),
    },
    {
      label: t('u4.summary.participants'),
      value: (
        <Box variant="awsui-value-large" data-testid="u4-summary-participants">
          {detail.hasAudit ? participantsText(t, numbers) : none}
        </Box>
      ),
    },
  );
  return (
    <div data-testid="u4-summary">
      <Container>
        <KeyValuePairs columns={items.length === 4 ? 4 : 3} items={items} />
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
      <SummaryNumbers />
      <NumberSlot id="intent.detail.traceSummary" context={context} />
      <NumberSlot id="intent.detail.version" context={context} />
    </SpaceBetween>
  );
}
