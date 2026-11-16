// U12 onboarding card (BR89.1, BR89.2; interaction-spec.md OnboardingCard): a Cloudscape info
// Alert with [출처 등록] (to /settings), [샘플 모드 켜기] (real mode only: saves the sample mode
// and asks the status again) and [시연 시작] (the number slot dashboard.onboarding.demo, which
// U7 fills - U3 cannot import U7). [닫기] writes this browser's flag, hides the card and moves
// the focus to the hero section (U39 A-4; its "핵심 지표" heading is visually hidden). It sends no request of its own (NFR1.25).
import Alert from '@cloudscape-design/components/alert';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useState } from 'react';
import { useT } from '../app-shell/messages.ts';
import { navigate } from '../app-shell/router.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { saveSettings } from '../u2-ingestion/api.ts';
import { onboardingOf, readDismissed, writeDismissed } from './onboarding.ts';
import { NumberSlot } from './slots.tsx';

/**
 * U39 (A-4): the id of the hero section (U8 HeroSlot draws it; the same literal, U3 cannot import
 * U8). The hero heading is visually hidden now, so the focus goes to the visible section.
 */
export const HERO_FOCUS_ID = 'dashboard-hero';

export interface OnboardingCardProps {
  readonly dataMode: 'demo' | 'real';
  readonly sourceCount: number | null;
  readonly intentCount: number;
  /** No records at all (BR89.1): always shown, without [닫기]. */
  readonly empty: boolean;
}

export function OnboardingCard(props: OnboardingCardProps) {
  const t = useT();
  const { refreshStatus, reportError } = useShell();
  const [dismissed, setDismissed] = useState(() => readDismissed());
  const card = onboardingOf({ ...props, dismissed });
  if (!card.show) return null;
  const dismiss = (): void => {
    // A storage that cannot be written hides the card for this screen only (no error shown).
    writeDismissed();
    setDismissed(true);
    document.getElementById(HERO_FOCUS_ID)?.focus();
  };
  return (
    <div data-testid="onboarding-card">
      <Alert
        type="info"
        header={t('u3.onboarding.title')}
        dismissible={card.dismissible}
        onDismiss={dismiss}
        i18nStrings={{ dismissAriaLabel: t('u3.onboarding.dismiss') }}
      >
        <SpaceBetween size="s">
          <span>{t(props.empty ? 'u3.dashboard.empty' : 'u3.onboarding.body')}</span>
          <SpaceBetween direction="horizontal" size="s">
            {card.buttons.includes('settings') && (
              <Button onClick={() => navigate('/settings')} data-testid="onboarding-settings">
                {t('u3.onboarding.settings')}
              </Button>
            )}
            {card.buttons.includes('demo-mode') && (
              <Button
                onClick={() =>
                  void saveSettings({ dataMode: 'demo' }).then(refreshStatus, reportError)
                }
                data-testid="onboarding-demo-mode"
              >
                {t('u3.onboarding.demoMode')}
              </Button>
            )}
            {card.buttons.includes('demo-start') && <NumberSlot id="dashboard.onboarding.demo" />}
          </SpaceBetween>
        </SpaceBetween>
      </Alert>
    </div>
  );
}
