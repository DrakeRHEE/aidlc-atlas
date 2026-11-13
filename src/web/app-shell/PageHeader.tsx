// U38 PageHeader (BR381.2; AC6.1.1; FR6.1, SG-13): the one page head of every screen - the h1,
// a one-line description of what the screen shows, the actions on the right and an optional
// counter - drawn right under the breadcrumbs and apart from any table, so a screen keeps
// exactly one h1 while its table loads, fails or is empty (NFR3.381, NFR3.387). It passes its
// props straight to Cloudscape's Header variant="h1". Every text is a React child only
// (NFR2.381): a string is drawn as text, never as markup.
import Header from '@cloudscape-design/components/header';
import type { ReactNode } from 'react';

export interface PageHeaderProps {
  /** The screen's title (the h1). */
  readonly title: ReactNode;
  /** One line about what the screen shows (a fixed text, or the screen's own dynamic line). */
  readonly description?: ReactNode;
  /** The screen's action buttons, drawn on the right. */
  readonly actions?: ReactNode;
  /** e.g. "(12)". */
  readonly counter?: string;
}

export function PageHeader({ title, description, actions, counter }: PageHeaderProps) {
  return (
    <div data-testid="page-header">
      <Header
        variant="h1"
        {...(description !== undefined ? { description } : {})}
        {...(actions !== undefined ? { actions } : {})}
        {...(counter !== undefined ? { counter } : {})}
      >
        {title}
      </Header>
    </div>
  );
}
