// U7 slot dashboard.onboarding.demo (C26, BR89.2; U19 BR121.5): the [시연 시작] button of the
// dashboard onboarding card. The same action as the top-bar button (useGuide().start); while
// the TOUR runs it says so and moves the focus into the guide (reopening it when hidden).
import Button from '@cloudscape-design/components/button';
import { useT } from '../../app-shell/messages.ts';
import type { SlotProps } from '../../app-shell/registry.ts';
import { useGuide } from '../guide-state.tsx';

export function DemoStartButton(_props: SlotProps) {
  const t = useT();
  const { running, guideFront, start, reopen, focusPanel } = useGuide();
  return (
    <Button
      onClick={running ? (guideFront ? focusPanel : reopen) : start}
      data-testid="u7-onboarding-demo-start"
      // U37 (BR375.3, Q5 A): the play sign is the button's icon, not a character in the text.
      {...(running ? {} : { iconName: 'caret-right-filled' as const })}
    >
      {running ? t('u7.onboarding.running') : t('u7.onboarding.start')}
    </Button>
  );
}
