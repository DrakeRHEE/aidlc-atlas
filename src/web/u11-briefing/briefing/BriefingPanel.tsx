// U44 briefing panel (rules.md BR446.5, BR447.1; logical-components.md LC-17; review R-03): what
// the U33 / U36 briefing place drew, split out of BriefingSlot so one request can feed two
// places - the slot (team detail, summary tab) and the dashboard's org line. It takes the state
// hook's result and draws the card, the preview modal and the `fallback` (the anomaly list) by the
// slot's rules: while the state is asked or off, the fallback alone (with the retry line of a
// failed state request); beside a card that is not done, the card and then the fallback; a done
// card alone. [취소] gives the focus back to [만들기], an accepted [보내기] moves it to the head.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useEffect, useRef, type ReactNode } from 'react';
import type { BriefingPartProps } from '../boundary.tsx';
import { BriefingCard } from './BriefingCard.tsx';
import { useBriefingT } from './briefing-messages.ts';
import { PreviewModal } from './PreviewModal.tsx';
import type { BriefingHook } from './use-briefing.ts';

export interface BriefingPanelProps {
  readonly briefing: BriefingHook;
  /** The anomaly list's scope inside the card (null: the organization's list). */
  readonly scope: BriefingPartProps['scope'];
  /** What the place draws without a done card: the anomaly list. */
  readonly fallback: ReactNode;
  /** BR447.1: the card head's level (2 by default). */
  readonly headingLevel?: 2 | 3;
  /** SD-7: the card head's id (the org line's region names the card with it). */
  readonly headId?: string;
}

export function BriefingPanel(props: BriefingPanelProps) {
  const t = useBriefingT();
  const { briefing } = props;
  const { state, sent } = briefing;
  const box = useRef<HTMLDivElement>(null);
  const focus = (testId: string) =>
    box.current?.querySelector<HTMLElement>(`[data-testid="${testId}"]`)?.focus();
  // Code review R-01: only a send accepted while this panel is drawn moves the focus to the head.
  // The org card's panel goes away when the card is closed while the hook keeps `sent`, so a
  // reopened card starts from the count it finds and leaves the focus on its toggle.
  const handled = useRef(sent);
  useEffect(() => {
    if (sent <= handled.current) return;
    handled.current = sent;
    focus('briefing-head');
  }, [sent]);
  if (state !== null && state.state !== 'off') {
    const cancel = () => {
      briefing.cancel();
      setTimeout(() => focus('briefing-create'), 0);
    };
    const org = state.scope.kind === 'org';
    return (
      <div data-testid="briefing-slot" ref={box}>
        <SpaceBetween size="l">
          <BriefingCard
            state={state}
            scope={props.scope}
            reloaded={briefing.reloaded}
            postFailed={briefing.postFailed}
            onCreate={briefing.create}
            blocked={briefing.blocked}
            headingLevel={props.headingLevel}
            headId={props.headId}
          />
          {state.state !== 'done' && props.fallback}
        </SpaceBetween>
        <PreviewModal
          preview={briefing.preview}
          scopeLabel={org ? t('u11.briefing.org.scope') : state.scope.label}
          onSend={briefing.send}
          onDismiss={cancel}
        />
      </div>
    );
  }
  return (
    <div data-testid="briefing-slot">
      <SpaceBetween size="xs">
        {props.fallback}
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
