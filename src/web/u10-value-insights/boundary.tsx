// U24 lazy places of the six value parts (NFR10.241; security-design.md "오류 경계", design
// review R-02/R-03). Only these wrappers, the messages and the registration are in the entry
// bundle; each part's code loads with a fixed import() into the `value-insights` chunk the first
// time its place is drawn (the u9 register.ts way). Each place is its own error boundary (the
// ExplorerPanelBoundary / SpreadTabBoundary way): a part whose chunk or render fails fails
// alone - the lead block is then left out, a card or line says so in place with a retry - and
// the rest of the dashboard, summary tab or settings screen stays (NFR6.241).
// While a chunk loads, the place keeps the part's own loading height (a card skeleton for the
// cards, one line for the lead, the summary line and the scale row) so nothing jumps.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import SpaceBetween from '@cloudscape-design/components/space-between';
import {
  Component,
  createElement,
  lazy,
  Suspense,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { Skeleton } from '../app-shell/visual/index.ts';

/** card: a Container-sized place; line: one line of text (the lead block, lines and rows). */
export type PlaceKind = 'card' | 'line';

/** The loading look shared by the Suspense fallback and the parts' own loading state. */
export function PlaceSkeleton({ kind }: { kind: PlaceKind }) {
  const t = useT();
  const skeleton = (
    <Skeleton shape={kind === 'card' ? 'card' : 'row'} busyLabel={t('u10.value.loading')} />
  );
  return kind === 'card' ? <Container>{skeleton}</Container> : skeleton;
}

class PartBoundary extends Component<
  {
    name: string;
    fallback: (retry: () => void) => ReactNode;
    onRetry(): void;
    children: ReactNode;
  },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    // The part and the error name only, never content (the NFR6.42 rule of the chart boundary).
    console.error(
      'u24-part-failed',
      this.props.name,
      error instanceof Error ? error.name : 'unknown',
    );
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback(() => {
      this.props.onRetry();
      this.setState({ failed: false });
    });
  }
}

/**
 * The in-place failure of a part: the one failure wording and a [다시 시도] button (BR227.1 -
 * never a shell notice). Both failure paths of a part use it, so a chunk that did not load and
 * a request that failed look the same and offer the same way back (review R-05): `lazyPlace`
 * below for the first, the parts themselves (with the hook's retry) for the second.
 */
export function FailedInPlace({ testId, retry }: { testId: string; retry: () => void }) {
  const t = useT();
  return (
    <SpaceBetween size="xs" direction="horizontal">
      <Box data-testid={`${testId}-failed`}>{t('u10.value.failed')}</Box>
      <Button onClick={retry} data-testid={`${testId}-retry`}>
        {t('u10.value.retry')}
      </Button>
    </SpaceBetween>
  );
}

/**
 * A lazy part in its own boundary and Suspense; `load` is a fixed import() (tests fake one).
 * `testId` names the place; its failure text and retry button add -failed and -retry. With
 * `omit` a failure draws nothing (the lead block, BR227.1); otherwise the failure text and a
 * retry button, inside a Container for a card place.
 */
export function lazyPlace<P extends object>(
  load: () => Promise<{ default: ComponentType<P> }>,
  kind: PlaceKind,
  testId: string,
  omit = false,
): ComponentType<P> {
  function Place(props: P) {
    // A new lazy component per attempt: React.lazy keeps a failed import.
    const [Part, setPart] = useState(() => lazy(load));
    const failed = (retry: () => void) => {
      if (omit) return null;
      const body = <FailedInPlace testId={testId} retry={retry} />;
      return kind === 'card' ? <Container>{body}</Container> : body;
    };
    return (
      <div data-testid={testId}>
        <PartBoundary name={testId} onRetry={() => setPart(() => lazy(load))} fallback={failed}>
          <Suspense fallback={<PlaceSkeleton kind={kind} />}>{createElement(Part, props)}</Suspense>
        </PartBoundary>
      </div>
    );
  }
  return Place;
}

export const LeadPlace = lazyPlace<SlotProps>(
  () => import('./LeadSentence.tsx').then((m) => ({ default: m.LeadSentence })),
  'line',
  'u10-lead-place',
  true,
);
export const AssurancePlace = lazyPlace<SlotProps>(
  () =>
    import('./GovernanceAssuranceCard.tsx').then((m) => ({ default: m.GovernanceAssuranceCard })),
  'card',
  'u10-assurance-place',
);
export const SavingsPlace = lazyPlace<SlotProps>(
  () => import('./SavingsCard.tsx').then((m) => ({ default: m.SavingsCard })),
  'card',
  'u10-savings-place',
);
export const LeverageLinePlace = lazyPlace<SlotProps>(
  () => import('./LeverageLine.tsx').then((m) => ({ default: m.LeverageLine })),
  'line',
  'u10-leverage-place',
);
export const ScaleRowPlace = lazyPlace<SlotProps>(
  () => import('./ScaleRow.tsx').then((m) => ({ default: m.ScaleRow })),
  'line',
  'u10-scale-place',
);
/** BR224: the settings section, placed by web-u2 itself (the allowed screen-to-screen way). */
export const BaselineSettingsPlace = lazyPlace<object>(
  () =>
    import('./BaselineSettingsSection.tsx').then((m) => ({ default: m.BaselineSettingsSection })),
  'card',
  'u10-baseline-place',
);
