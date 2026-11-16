// U27 feed group line (BR251.2, BR251.4, NFR3.271, NFR8.271): one line for a run of two or more
// alike events - the kind badge (an answer record, which has no letter and so no badge, shows
// its kind name instead), the count and the stage. The toggle is a button with aria-expanded
// (U17 fold precedent; click, Enter and Space); opened, the run's own event rows follow, given
// as children. Record text stays React text.
// U40 (BR404.5, SG-38): the count is a neutral U38 TintedBadge chip, the fold mark the Cloudscape
// caret icon, and the button its own normal-weight class (it borrowed the gantt's bold one).
import Icon from '@cloudscape-design/components/icon';
import type { ReactNode } from 'react';
import { useT } from '../../app-shell/messages.ts';
import { TintedBadge } from '../../app-shell/visual/index.ts';
import { DecisionKind as KindBadge } from '../DecisionKind.tsx';
import { stageText } from '../format.ts';
import type { FeedLine } from './feed-groups.ts';

type FeedGroup = Extract<FeedLine, { type: 'group' }>;

export const feedGroupId = (key: string): string =>
  `u4-feed-group-${key.replace(/[^A-Za-z0-9_-]/g, '_')}`;

export function FeedGroupRow(props: {
  group: FeedGroup;
  expanded: boolean;
  onToggle(): void;
  children: ReactNode;
}) {
  const t = useT();
  const { group, expanded } = props;
  const first = group.events[0]!;
  const members = `${feedGroupId(group.key)}-rows`;
  return (
    <div
      className="u4-feed-group"
      data-testid="u4-feed-group"
      data-group-key={group.key}
      data-count={group.events.length}
    >
      <button
        type="button"
        className="u4-feed-group-toggle"
        aria-expanded={expanded}
        aria-controls={members}
        onClick={props.onToggle}
        data-testid="u4-feed-group-toggle"
      >
        <span aria-hidden="true" data-testid="u4-feed-group-caret">
          <Icon name={expanded ? 'caret-down-filled' : 'caret-right-filled'} />
        </span>
        {first.kind === 'answer-record' ? (
          <span>{t('u4.kind.answer-record')}</span>
        ) : (
          <KindBadge event={first} />
        )}{' '}
        <TintedBadge
          text={t('u4.feed.groupCount', { count: group.events.length })}
          testId="u4-feed-group-count"
        />{' '}
        <span>— {stageText(t, first.stage, first.unit)}</span>
      </button>
      <div id={members} className="u4-feed-group-rows">
        {expanded && props.children}
      </div>
    </div>
  );
}
