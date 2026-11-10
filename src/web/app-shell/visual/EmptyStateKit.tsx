// U22 C43 EmptyStateKit (BR202.1, BR202.2; AC10.1.2; NFR2.221): the one empty-state shape -
// title, one-line description, and an action button only when there is an action. A positive
// emptiness ("every clone is linked") gets the confirmation tone: a decorative aria-hidden ✓
// plus SR-readable good-news words, so the tone never rides on the icon alone (NFR3). Every
// string renders as React text children only (NFR2.221). Screens apply this on U28.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import { useT } from '../messages.ts';
import './visual-kit.css';

export interface EmptyStateAction {
  readonly label: string;
  readonly onClick: () => void;
}

export interface EmptyStateKitProps {
  readonly title: string;
  readonly description: string;
  /** Omitted -> no button (BR202.1). */
  readonly action?: EmptyStateAction;
  /** true -> the ✓ confirmation tone (BR202.2). */
  readonly positive: boolean;
}

export function EmptyStateKit(props: EmptyStateKitProps) {
  const t = useT();
  return (
    <div
      className="atlas-empty"
      data-testid="empty-state"
      data-positive={props.positive ? 'true' : 'false'}
    >
      <Box variant="strong" textAlign="center" color="inherit">
        {props.positive && (
          <>
            <span aria-hidden="true" data-testid="empty-state-check">
              ✓{' '}
            </span>
            <span className="atlas-visually-hidden">{t('u10.visual.empty.positive')}</span>
          </>
        )}
        <span data-testid="empty-state-title">{props.title}</span>
      </Box>
      <Box variant="p" textAlign="center" color="text-body-secondary">
        <span data-testid="empty-state-description">{props.description}</span>
      </Box>
      {props.action && (
        <Box textAlign="center">
          <Button onClick={props.action.onClick} data-testid="empty-state-action">
            {props.action.label}
          </Button>
        </Box>
      )}
    </div>
  );
}
