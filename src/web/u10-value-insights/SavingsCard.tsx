// U24 savings estimate card, place dashboard.savings since U39 (BR223.1-BR223.2, BR227.1; US2.2; AC2.1.4,
// AC2.2.1, AC2.2.2, AC2.2.4): the server's savings.state is the only branch signal -
//   unset              the guide and [설정으로 가기]
//   estimated          the whole-money amount, an always-on [추정] badge, "계산 근거 보기"
//   currency-mismatch  the mismatch guide, nothing converted
//   non-positive       a guide instead of an amount (a negative is never shown as a gain, nor
//                      hidden), the [추정] badge and the basis kept
// The basis lists each label with its formatted raw; the scope item by its name only. A failed
// request or an answer it cannot show says so inside the card (no shell notice).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import type { SlotProps } from '../app-shell/registry.ts';
import { followHandler } from '../app-shell/router.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { TintedBadge } from '../app-shell/visual/index.ts';
import { FailedInPlace, PlaceSkeleton } from './boundary.tsx';
import { savingsView, type BasisLine, type SavingsView } from './insights-view.ts';
// The savings wordings load with this chunk, not the entry (part-messages.ts).
import { usePartT } from './part-messages.ts';
import { useValueInsights } from './use-value-insights.ts';

const SETTINGS_PATH = '/settings';

/** U39 (BR396.1, SC-4): the U37 metric type tokens (24/30) in bold - token variables only. */
const METRIC = {
  fontSize: 'var(--atlas-font-metric-size)',
  lineHeight: 'var(--atlas-font-metric-line-height)',
  fontWeight: 700,
} as const;

function Basis({ lines }: { lines: readonly BasisLine[] }) {
  const t = usePartT();
  if (lines.length === 0) return null;
  return (
    <ExpandableSection headerText={t('u10.value.savings.basis')}>
      <ul data-testid="u10-savings-basis">
        {lines.map((line) => (
          <li key={line.labelKey}>
            {line.value === null ? t(line.labelKey) : `${t(line.labelKey)}: ${line.value}`}
          </li>
        ))}
      </ul>
    </ExpandableSection>
  );
}

function Body({ view }: { view: SavingsView }) {
  const t = usePartT();
  switch (view.kind) {
    case 'unset':
      return (
        <SpaceBetween size="s">
          <Box data-testid="u10-savings-unset">{t('u10.value.savings.unset')}</Box>
          <Button
            href={SETTINGS_PATH}
            onFollow={followHandler(SETTINGS_PATH)}
            data-testid="u10-savings-to-settings"
          >
            {t('u10.value.savings.toSettings')}
          </Button>
        </SpaceBetween>
      );
    case 'estimated':
      return (
        <SpaceBetween size="s">
          {/* U39 (BR396.1): the metric size (24/30, bold, tabular), below the hero number. */}
          <span className="atlas-number" style={METRIC} data-testid="u10-savings-amount">
            {view.amount}
          </span>
          <Basis lines={view.basis} />
        </SpaceBetween>
      );
    case 'currency-mismatch':
      return (
        <Box data-testid="u10-savings-mismatch">
          {t('u10.value.savings.mismatch', { currency: view.currency })}
        </Box>
      );
    case 'non-positive':
      return (
        <SpaceBetween size="s">
          <Box data-testid="u10-savings-non-positive">{t('u10.value.savings.nonPositive')}</Box>
          <Basis lines={view.basis} />
        </SpaceBetween>
      );
    case 'unavailable':
      return <Box data-testid="u10-savings-unavailable">{t('u10.value.savings.unavailable')}</Box>;
  }
}

export function SavingsCard(_props: SlotProps) {
  const t = usePartT();
  const { lang } = useShell();
  const state = useValueInsights(null);
  if (state.status === 'loading') return <PlaceSkeleton kind="card" />;
  const view = state.status === 'loaded' ? savingsView(state.data.savings, lang) : null;
  // The [추정] badge is always on where an estimate is spoken of (estimated, non-positive).
  const badge = view?.kind === 'estimated' || view?.kind === 'non-positive';
  return (
    <div data-testid="u10-savings" data-state={view?.kind ?? 'failed'}>
      <Container
        header={
          <Header variant="h2">
            <SpaceBetween size="xs" direction="horizontal">
              <span>{t('u10.value.savings.title')}</span>
              {/* U39 (BR396.2): the tinted (name-tag) badge; the test id stays. */}
              {badge && (
                <TintedBadge text={t('u10.value.savings.badge')} testId="u10-savings-badge" />
              )}
            </SpaceBetween>
          </Header>
        }
      >
        {view === null ? (
          // A failed request offers the same way back as a failed chunk (review R-05).
          <FailedInPlace
            testId="u10-savings"
            retry={state.status === 'error' ? state.retry : () => undefined}
          />
        ) : (
          <Body view={view} />
        )}
      </Container>
    </div>
  );
}
