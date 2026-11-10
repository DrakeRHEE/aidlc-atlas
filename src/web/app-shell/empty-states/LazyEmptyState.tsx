// U28 lazy empty state (BR263.1-BR263.4; NFR1.281, NFR6.281; performance-design.md section 1).
// The entry side of the `empty-states` chunk: a screen's empty slot draws
// <LazyEmptyState place fallback action? testId?>. Until the chunk arrives - and when it fails -
// the place shows today's one empty line unchanged (plus the action button the place already
// had, with its old test id), so nothing waits; once loaded, the same place shows the U22
// EmptyStateKit (title + one-line description, the action, the ✓ tone where positive).
// One error boundary per place: a failed chunk or render keeps only that place on its fallback
// line, and the rest of the screen stays. No retry button (the empty state is a secondary
// form); after a failure the next mount (another visit) tries again, and after a success later
// mounts draw the kit at once from the loader's cache. One import() path, so the browser
// fetches the chunk once.
// The chunk is loaded from an effect and its component kept in state - not through
// React.lazy + Suspense - so a screen's render never suspends on it: a suspended first render
// is thrown away and restarted from the root when the chunk resolves, which runs the screen's
// own lazy state initializers again (it broke U21's read-once width judgement).
// The existing test id of each place sits on the wrapping div around both forms (BR263.4).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import {
  Component,
  createElement,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import type { EmptyPlaceId } from './empty-state-places.ts';

export type { EmptyPlaceId } from './empty-state-places.ts';

/** An action the place already had (never a new one, BR263.2). */
export interface LazyEmptyAction {
  readonly label: string;
  readonly onClick: () => void;
  /** The old button's test id, kept on the fallback line's button (e.g. u3-intent-clear). */
  readonly fallbackTestId: string;
}

export interface LazyEmptyStateProps {
  readonly place: EmptyPlaceId;
  /** Today's empty wording, already translated by the screen with its own key. */
  readonly fallback: string;
  readonly action?: LazyEmptyAction;
  /** The place's existing test id, on the wrapper around both forms. */
  readonly testId?: string;
}

/** What the chunk's component receives. */
export interface EmptyStatesProps {
  readonly place: string;
  readonly fallback: string;
  readonly action?: LazyEmptyAction;
}

type EmptyStatesModule = { default: ComponentType<EmptyStatesProps> };

/** Today's one empty line (and the place's action button), drawn before / instead of the kit. */
export function EmptyFallbackLine(props: { text: string; action?: LazyEmptyAction }) {
  const { action } = props;
  return (
    <Box textAlign="center" data-testid="empty-state-fallback">
      {action ? (
        <SpaceBetween size="s">
          <span>{props.text}</span>
          <Button onClick={action.onClick} data-testid={action.fallbackTestId}>
            {action.label}
          </Button>
        </SpaceBetween>
      ) : (
        props.text
      )}
    </Box>
  );
}

/** The place and the error name only, never content (the NFR6.42 rule of the boundaries). */
function reportFailure(place: string, error: unknown): void {
  console.warn('u28-empty-state-failed', place, error instanceof Error ? error.name : 'unknown');
}

class EmptyStateBoundary extends Component<
  { place: string; fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    reportFailure(this.props.place, error);
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** A LazyEmptyState over a given chunk loader (tests pass a fake one; U24 lazyPlace shape). */
export function lazyEmptyState(
  load: () => Promise<EmptyStatesModule>,
): ComponentType<LazyEmptyStateProps> {
  // Once this loader has succeeded, later mounts start from the loaded component and draw the
  // kit on their first render (no fallback-line swap, no new import()). Failures are not kept,
  // so a mount after a failure tries again.
  let loaded: ComponentType<EmptyStatesProps> | null = null;
  function LazyEmptyStatePlace(props: LazyEmptyStateProps) {
    const { place } = props;
    const [Part, setPart] = useState<ComponentType<EmptyStatesProps> | null>(() => loaded);
    const ready = Part !== null;
    useEffect(() => {
      if (ready) return undefined;
      let active = true;
      load().then(
        (module) => {
          loaded = module.default;
          if (active) setPart(() => module.default);
        },
        (error: unknown) => {
          if (active) reportFailure(place, error);
        },
      );
      return () => {
        active = false;
      };
    }, [place, ready]);
    const line = <EmptyFallbackLine text={props.fallback} action={props.action} />;
    const partProps: EmptyStatesProps = {
      place,
      fallback: props.fallback,
      ...(props.action ? { action: props.action } : {}),
    };
    return (
      <div data-testid={props.testId}>
        {Part === null ? (
          line
        ) : (
          <EmptyStateBoundary place={place} fallback={line}>
            {createElement(Part, partProps)}
          </EmptyStateBoundary>
        )}
      </div>
    );
  }
  return LazyEmptyStatePlace;
}

/** The `empty-states` chunk (a fixed import() path). */
export const LazyEmptyState = lazyEmptyState(() => import('./EmptyStates.tsx'));
