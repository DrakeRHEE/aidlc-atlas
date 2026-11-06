// U7 slot dashboard.onboarding.demo (C26, BR89.2): the [시연 시작] button of the dashboard
// onboarding card. The same action as the top-bar button (useGuide().start); while the guide
// panel is open it says so and moves the focus into the panel instead.
import Button from '@cloudscape-design/components/button';
import { useT } from '../../app-shell/messages.ts';
import type { SlotProps } from '../../app-shell/registry.ts';
import { useGuide } from '../guide-state.tsx';

export function DemoStartButton(_props: SlotProps) {
  const t = useT();
  const { isOpen, start, focusPanel } = useGuide();
  return (
    <Button onClick={isOpen ? focusPanel : start} data-testid="u7-onboarding-demo-start">
      {isOpen ? t('u7.onboarding.running') : t('u7.onboarding.start')}
    </Button>
  );
}
