// U28 empty states of the lazy `empty-states` chunk (BR263.1-BR263.4; performance-design.md
// section 1). Finds the place in the place table, picks the wording in the shell's current
// language from the chunk's own message table, and draws the U22 EmptyStateKit - imported from
// its own file, never through the visual-kit index, so the kit stays out of the entry bundle.
// The place's existing action becomes the kit's action button (`empty-state-action`). An
// unknown place or a missing wording keeps the fallback line (NFR6.281).
import { useShell } from '../shell-context.tsx';
import { EmptyStateKit } from '../visual/EmptyStateKit.tsx';
import { EMPTY_STATE_MESSAGES } from './empty-state-messages.ts';
import { emptyStateContent } from './empty-state-places.ts';
import { EmptyFallbackLine, type EmptyStatesProps } from './LazyEmptyState.tsx';

export default function EmptyStates(props: EmptyStatesProps) {
  const { lang } = useShell();
  const bundle = EMPTY_STATE_MESSAGES[lang];
  const content = emptyStateContent(props.place, props.fallback, (key) => bundle[key]);
  if (content === null) return <EmptyFallbackLine text={props.fallback} action={props.action} />;
  const { action } = props;
  return (
    <EmptyStateKit
      title={content.title}
      description={content.description}
      positive={content.positive}
      {...(action ? { action: { label: action.label, onClick: action.onClick } } : {})}
    />
  );
}
