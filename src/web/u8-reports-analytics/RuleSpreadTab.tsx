// Rule spread tab (W36 step 5; BR67, AC5.8.1): the groups of the same learned rule ('N개
// 스페이스', first learned date; opening a group lists its spaces with links to the U3 team
// screen) and the learned rule count per space. Rule texts are drawn as text only.
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import type { RuleSpaceCount, RuleSpreadAnalytics } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { numberColumn } from '../app-shell/visual/index.ts';
import { spaceHref } from './paths.ts';

export function RuleSpreadTab({ data }: { data: RuleSpreadAnalytics }) {
  const t = useT();
  const labels = new Map(data.bySpace.map((s) => [s.spaceKey, s.label]));
  if (data.groups.length === 0) {
    return (
      <Container>
        {/* U46 (BR461.1): the empty-state kit, today's sentence as its title. */}
        <LazyEmptyState
          place="reports.rules"
          fallback={t('u8.rules.empty')}
          testId="u8-rules-empty"
        />
      </Container>
    );
  }
  return (
    <SpaceBetween size="l">
      <Container header={<Header variant="h2">{t('u8.rules.title')}</Header>}>
        <SpaceBetween size="s">
          {data.groups.map((g) => (
            <div key={`${g.firstLearnedAt}|${g.text}`} data-testid="u8-rule-group">
              <Box variant="p">
                <span data-testid="u8-rule-text">{g.text}</span>
              </Box>
              <Box variant="small">
                <span data-testid="u8-rule-spaces">
                  {t('u8.rules.spaces', { count: g.spaceCount })}
                </span>
                {' · '}
                {t('u8.rules.firstLearned', { date: g.firstLearnedAt })}
              </Box>
              <ExpandableSection headerText={t('u8.rules.open')} variant="footer">
                <ul>
                  {g.spaces.map((key) => (
                    <li key={key}>
                      <Link href={spaceHref(key)} onFollow={followHandler(spaceHref(key))}>
                        {labels.get(key) ?? key}
                      </Link>
                    </li>
                  ))}
                </ul>
              </ExpandableSection>
            </div>
          ))}
        </SpaceBetween>
      </Container>
      <div data-testid="u8-rules-by-space">
        <Table<RuleSpaceCount>
          variant="container"
          header={<Header variant="h2">{t('u8.rules.bySpace')}</Header>}
          items={[...data.bySpace]}
          trackBy="spaceKey"
          columnDefinitions={[
            { id: 'space', header: t('u8.rules.space'), isRowHeader: true, cell: (s) => s.label },
            // U38 (BR384.2): the count is an end-aligned number column.
            numberColumn({ id: 'count', header: t('u8.rules.count'), cell: (s) => s.learnedCount }),
          ]}
        />
      </div>
    </SpaceBetween>
  );
}
