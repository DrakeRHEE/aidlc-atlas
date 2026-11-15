// U33 briefing place of the team detail and the summary tab (BR339.1; frontend-components.md
// section 1; performance-design.md section 6 "꺼짐 상태의 그림"; reliability-design.md section 1).
// The anomaly list is drawn at once - while the state request is on its way, and for good when
// the state is off (every U33 run without the test-only switch) - so the list waits for no
// briefing answer. Any other state swaps in the briefing card. A failed state request keeps the
// list and adds one line with [다시 시도] inside this place only.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { AnomalySlot } from '../AnomalySlot.tsx';
import type { BriefingPartProps } from '../boundary.tsx';
import { BriefingCard } from './BriefingCard.tsx';
import { useBriefingT } from './briefing-messages.ts';
import { useBriefing } from './use-briefing.ts';

type Scope = NonNullable<BriefingPartProps['scope']>;

function ScopedSlot({ scope }: { scope: Scope }) {
  const t = useBriefingT();
  const briefing = useBriefing(scope);
  const { state } = briefing;
  if (state !== null && state.state !== 'off') {
    return (
      <div data-testid="briefing-slot">
        <BriefingCard
          state={state}
          scope={scope}
          reloaded={briefing.reloaded}
          postFailed={briefing.postFailed}
          onCreate={briefing.create}
        />
      </div>
    );
  }
  return (
    <div data-testid="briefing-slot">
      <SpaceBetween size="xs">
        <AnomalySlot scope={scope} />
        {briefing.failed && (
          <SpaceBetween size="xs" direction="horizontal" alignItems="center">
            <Box data-testid="briefing-state-failed">{t('u11.briefing.state.failed')}</Box>
            <Button onClick={briefing.reload} data-testid="briefing-state-retry">
              {t('u11.briefing.retry')}
            </Button>
          </SpaceBetween>
        )}
      </SpaceBetween>
    </div>
  );
}

export function BriefingSlot({ scope }: BriefingPartProps) {
  if (scope === null) return <AnomalySlot scope={scope} />;
  return <ScopedSlot scope={scope} />;
}
