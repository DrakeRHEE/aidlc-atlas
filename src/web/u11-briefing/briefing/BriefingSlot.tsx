// U33 briefing place of the team detail and the summary tab (BR339.1; frontend-components.md
// section 1; performance-design.md section 6 "꺼짐 상태의 그림"; reliability-design.md section 1).
// The anomaly list is drawn at once - while the state request is on its way, and for good when
// the state is off - so the list waits for no briefing answer. Any other state swaps in the
// briefing card. A failed state request keeps the list and adds one line with [다시 시도] inside
// this place only.
// U36 (rules.md BR368.3, BR369.6-BR369.8; interaction-spec BriefingCard States; RD-5):
//   - off in real mode (and the simulation) keeps the list with the enable link; off in sample
//     mode (no sample for the scope) keeps it with "이 범위에는 샘플 브리핑이 없습니다", no link;
//   - beside a card that is not done (ready, generating, failed, a blocked warning) the anomaly
//     list stays under it (interaction-spec: ready = the list + [만들기]); a done card replaces it;
//   - the preview modal opens here; [취소] gives the focus back to [만들기], an accepted
//     [보내기] moves it to the card head.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useEffect, useRef } from 'react';
import type { BriefingState } from '../../../shared/contracts/index.ts';
import { AnomalySlot, type AnomalyFooter } from '../AnomalySlot.tsx';
import type { BriefingPartProps } from '../boundary.tsx';
import { BriefingCard } from './BriefingCard.tsx';
import { useBriefingT } from './briefing-messages.ts';
import { PreviewModal } from './PreviewModal.tsx';
import { useBriefing } from './use-briefing.ts';

type Scope = NonNullable<BriefingPartProps['scope']>;

/**
 * BR368.3, BR369.6: the line under the list - nothing while the state is asked, the enable link
 * when off in real mode (or when the state could not be read), "no sample" when off in sample mode.
 */
function footerOf(state: BriefingState | null, failed: boolean): AnomalyFooter {
  if (state === null) return failed ? 'enable' : 'none';
  return state.sample ? 'no-sample' : 'enable';
}

function ScopedSlot({ scope }: { scope: Scope }) {
  const t = useBriefingT();
  const briefing = useBriefing(scope);
  const { state, sent } = briefing;
  const box = useRef<HTMLDivElement>(null);
  const focus = (testId: string) =>
    box.current?.querySelector<HTMLElement>(`[data-testid="${testId}"]`)?.focus();
  useEffect(() => {
    if (sent > 0) focus('briefing-head');
  }, [sent]);
  if (state !== null && state.state !== 'off') {
    const cancel = () => {
      briefing.cancel();
      setTimeout(() => focus('briefing-create'), 0);
    };
    return (
      <div data-testid="briefing-slot" ref={box}>
        <SpaceBetween size="l">
          <BriefingCard
            state={state}
            scope={scope}
            reloaded={briefing.reloaded}
            postFailed={briefing.postFailed}
            onCreate={briefing.create}
            blocked={briefing.blocked}
          />
          {state.state !== 'done' && <AnomalySlot scope={scope} footer="none" />}
        </SpaceBetween>
        <PreviewModal
          preview={briefing.preview}
          scopeLabel={state.scope.label}
          onSend={briefing.send}
          onDismiss={cancel}
        />
      </div>
    );
  }
  return (
    <div data-testid="briefing-slot">
      <SpaceBetween size="xs">
        <AnomalySlot scope={scope} footer={footerOf(state, briefing.failed)} />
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
