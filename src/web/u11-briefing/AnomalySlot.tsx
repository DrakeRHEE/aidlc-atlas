// U32 anomaly place of the team detail and the summary tab (C59; BR326.1, BR326.2, BR322.3;
// functional-spec.md section 4, reliability-design.md sections 1 and 5). States:
//   - loading: three still grey rows (no motion, U37);
//   - failed request: the failure text and [다시 시도] inside the place (never a shell notice);
//   - unreadable: "특이점을 읽지 못함" with [다시 시도] (never the "0 found" wording);
//   - partial: one line on top linking to the read issues, then the list;
//   - zero: the U28 empty state in its positive tone, then the enable link;
//   - one or more: the list (five lines + show all), then the enable link.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { followHandler } from '../app-shell/router.ts';
import { Skeleton } from '../app-shell/visual/index.ts';
import { AnomalyList } from './AnomalyList.tsx';
import type { BriefingPartProps } from './boundary.tsx';
import { EnableLink } from './EnableLink.tsx';
import { usePartT } from './part-messages.ts';
import { useAnomalies } from './use-anomalies.ts';

/** Where the read issues are listed (the sources and their read state). */
export const READ_ISSUES_HREF = '/settings';

function Retry({ testId, text, onRetry }: { testId: string; text: string; onRetry(): void }) {
  const t = usePartT();
  return (
    <SpaceBetween size="xs" direction="horizontal" alignItems="center">
      <Box data-testid={testId}>{text}</Box>
      <Button onClick={onRetry} data-testid={`${testId}-retry`}>
        {t('u11.anomalies.retry')}
      </Button>
    </SpaceBetween>
  );
}

/**
 * U36 (BR368.3, BR369.6): what the list ends with - the enable link (off in real mode, the default),
 * the "no sample" line (sample mode without a sample for the scope; no link), or nothing (beside a
 * briefing card, which has its own [만들기]).
 */
export type AnomalyFooter = 'enable' | 'no-sample' | 'none';

function Footer({ footer }: { footer: AnomalyFooter }) {
  const t = usePartT();
  if (footer === 'enable') return <EnableLink />;
  if (footer === 'no-sample') {
    return <Box data-testid="anomaly-no-sample">{t('u11.anomalies.no-sample')}</Box>;
  }
  return null;
}

function Body({ scope, footer }: BriefingPartProps & { footer: AnomalyFooter }) {
  const t = usePartT();
  const { value, failed, reload } = useAnomalies(scope);
  if (failed)
    return <Retry testId="anomaly-failed" text={t('u11.anomalies.failed')} onRetry={reload} />;
  if (value === null) {
    return (
      <div data-testid="anomaly-loading">
        {[0, 1, 2].map((n) => (
          <Skeleton key={n} shape="row" busyLabel={t('u11.anomalies.loading')} />
        ))}
      </div>
    );
  }
  if (value.readState === 'unreadable') {
    return (
      <Retry testId="anomaly-unreadable" text={t('u11.anomalies.unreadable')} onRetry={reload} />
    );
  }
  return (
    <SpaceBetween size="s">
      {value.readState === 'partial' && (
        <Box data-testid="anomaly-partial">
          {t('u11.anomalies.partial')} -{' '}
          <Link href={READ_ISSUES_HREF} onFollow={followHandler(READ_ISSUES_HREF)}>
            {t('u11.anomalies.partial.link')}
          </Link>
        </Box>
      )}
      {value.total === 0 ? (
        <LazyEmptyState
          place="anomalies.none"
          fallback={t('u11.anomalies.empty.title')}
          testId="anomaly-empty"
        />
      ) : (
        <AnomalyList items={value.items} total={value.total} />
      )}
      <Footer footer={footer} />
    </SpaceBetween>
  );
}

export function AnomalySlot({
  scope,
  footer = 'enable',
}: BriefingPartProps & { readonly footer?: AnomalyFooter }) {
  const t = usePartT();
  return (
    <div data-testid="anomaly-slot">
      <Container header={<Header variant="h2">{t('u11.anomalies.title')}</Header>}>
        <Body scope={scope} footer={footer} />
      </Container>
    </div>
  );
}
