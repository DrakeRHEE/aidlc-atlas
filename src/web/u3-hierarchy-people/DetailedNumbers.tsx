// U18 DetailedNumbers (BR116.1-BR116.3, AC2.3.1, AC2.3.2, US2.3): the folded '자세한 숫자'
// section (U39 BR393.3: right under the hero, the inline variant). It holds every number the first screen gave up: the
// six earlier count cards (cardsOf moved here from Dashboard.tsx unchanged - same values, test
// ids and hrefs) and the filled slot cards (cost with its * footnote from the slot itself,
// elapsed, decisions; SLOT_OWNERS unchanged). A slot nobody fills renders nothing and the
// heading count drops (the existing slot rule); a failed slot still renders its own
// '불러오지 못함' card, so the others and the count stay (NFR9.182). The section always starts
// collapsed and the open state lives in this component's state only - no URL, no storage
// (BR116.2, NFR5.181); ExpandableSection is controlled so that ownership is visible here.
// U24 (BR226.2, FD review R-01/R-10): below the cards, the place dashboard.detailed.scale-row,
// which the value screens fill with the output-scale row. It is a row, not a card: the heading
// count stays the number of cards.
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useState } from 'react';
import type { DashboardCounts } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { MetricCard } from '../app-shell/visual/index.ts';
import { scopeHref } from '../u1-walking-skeleton/scope.ts';
import { intentsHref, ORG_ASSIGNMENTS_PATH } from './paths.ts';
import { NumberSlot, useFilledSlots, type SlotId } from './slots.tsx';

const CARD_SLOTS: readonly SlotId[] = [
  'dashboard.card.elapsed',
  'dashboard.card.decisions',
  'dashboard.card.cost',
];

interface Card {
  readonly id: string;
  readonly labelKey: string;
  readonly value: number;
  readonly href: string;
}

/** BR19.2 (U3), kept by U18 (BR116.3): where each of the six earlier cards goes. */
function cardsOf(d: DashboardCounts): Card[] {
  const explore = scopeHref({});
  return [
    { id: 'orgs', labelKey: 'u3.dashboard.card.orgs', value: d.orgCount, href: explore },
    {
      id: 'projects',
      labelKey: 'u3.dashboard.card.projects',
      value: d.projectCount,
      href: explore,
    },
    { id: 'spaces', labelKey: 'u3.dashboard.card.spaces', value: d.spaceCount, href: explore },
    {
      id: 'intents',
      labelKey: 'u3.dashboard.card.intents',
      value: d.intentCount,
      href: intentsHref({}),
    },
    {
      id: 'in-flight',
      labelKey: 'u3.dashboard.card.inFlight',
      value: d.inFlightCount,
      href: intentsHref({ status: 'in-flight' }),
    },
    {
      id: 'unassigned',
      labelKey: 'u3.dashboard.card.unassigned',
      value: d.unassignedProjectCount,
      href: ORG_ASSIGNMENTS_PATH,
    },
  ];
}

export function DetailedNumbers({ data }: { data: DashboardCounts }) {
  const t = useT();
  // BR116.2: not remembered - component state only, collapsed on every mount.
  const [expanded, setExpanded] = useState(false);
  const filled = useFilledSlots(CARD_SLOTS);
  const count = cardsOf(data).length + filled.length;
  return (
    <div data-testid="dashboard-detailed-numbers">
      <ExpandableSection
        // U39 (BR393.3): the light inline variant, like the hero's [표로 보기] link.
        variant="inline"
        headerText={t('u3.dashboard.detailed.header', { count })}
        expanded={expanded}
        onChange={({ detail }) => setExpanded(detail.expanded)}
      >
        <SpaceBetween size="l">
          <ColumnLayout columns={4} minColumnWidth={300}>
            {cardsOf(data).map((card) => (
              <Container key={card.id}>
                {/* U14 (BR103.1): the shared card; the earlier test ids stay on the same parts. */}
                <MetricCard
                  label={t(card.labelKey)}
                  value={card.value}
                  href={card.href}
                  onFollow={followHandler(card.href)}
                  testids={{
                    root: `dashboard-card-${card.id}`,
                    link: `dashboard-card-${card.id}-link`,
                    value: `dashboard-card-${card.id}-value`,
                  }}
                />
              </Container>
            ))}
            {filled.map((id) => (
              <Container key={id}>
                <NumberSlot id={id} />
              </Container>
            ))}
          </ColumnLayout>
          <NumberSlot id="dashboard.detailed.scale-row" />
        </SpaceBetween>
      </ExpandableSection>
    </div>
  );
}
