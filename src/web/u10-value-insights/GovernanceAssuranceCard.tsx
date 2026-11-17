// U24 governance assurance card, place dashboard.assurance since U39 (BR222.1-BR222.3, BR227.1; US4;
// AC4.1.1, AC4.1.3, AC4.2.1): a positive-claim title ("감사 가능성") over the four C40 assurance
// items - "label p% (period)" and a link to the screen behind it (decision search x3, the
// trace list x1). An empty denominator drops that row to "집계 대상 없음" alone; a failed
// request says so inside the card (no shell notice). Texts from records never appear here.
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { followHandler } from '../app-shell/router.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { GlossaryPopover } from '../app-shell/visual/index.ts';
import { FailedInPlace, PlaceSkeleton } from './boundary.tsx';
import { assuranceRows, type AssuranceRow } from './insights-view.ts';
import { useValueInsights } from './use-value-insights.ts';

function Row({ row }: { row: AssuranceRow }) {
  const t = useT();
  const label = t(row.labelKey);
  return (
    <div data-testid="u10-assurance-row" data-key={row.key}>
      <SpaceBetween size="xs" direction="horizontal">
        <span>{label}</span>
        {row.pct === null ? (
          <Box variant="span" color="text-body-secondary">
            <span data-testid="u10-assurance-empty">{t('u10.value.assurance.empty')}</span>
          </Box>
        ) : (
          <Box variant="span" fontWeight="bold">
            <span data-testid="u10-assurance-pct">{`${row.pct}%`}</span>
          </Box>
        )}
        <Box variant="span" color="text-body-secondary">
          ({t(row.periodKey)})
        </Box>
        <Link
          href={row.href}
          onFollow={followHandler(row.href)}
          // The name starts with the visible link text (axe label-content-name-mismatch) and
          // names the row, so the three "찾기" links stay apart.
          ariaLabel={`${t(row.linkKey)}: ${label}`}
          data-testid="u10-assurance-link"
        >
          {t(row.linkKey)}
        </Link>
      </SpaceBetween>
    </div>
  );
}

export function GovernanceAssuranceCard(_props: SlotProps) {
  const t = useT();
  const { lang } = useShell();
  const state = useValueInsights(null);
  if (state.status === 'loading') return <PlaceSkeleton kind="card" />;
  const title = t('u10.value.assurance.title');
  return (
    <div data-testid="u10-assurance">
      <Container
        header={
          // U43 (BR437.2, SD-5): the explanation in the Header's info place, outside the h2, so
          // the heading's name stays the title.
          <Header variant="h2" info={<GlossaryPopover termId="assurance" name={title} />}>
            {title}
          </Header>
        }
      >
        {state.status === 'error' ? (
          <FailedInPlace testId="u10-assurance" retry={state.retry} />
        ) : (
          <SpaceBetween size="s">
            {assuranceRows(state.data.assurance, lang).map((row) => (
              <Row key={row.key} row={row} />
            ))}
          </SpaceBetween>
        )}
      </Container>
    </div>
  );
}
