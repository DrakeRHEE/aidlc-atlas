// Quality tab (W36 step 3; BR65, AC5.6.1, NFR7.18): per bucket (week or month) the reviews,
// NOT-READY verdicts and finding severities as bars with the same values written beside them
// (role="img" with the values as its label - colour never carries the meaning alone), the
// same values as a table, and '커버리지 정보 없음' under it.
import Box from '@cloudscape-design/components/box';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import type { QualityAnalytics, QualityBucket } from '../../shared/contracts/index.ts';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { numberColumn, semanticColor } from '../app-shell/visual/index.ts';

/**
 * U37 (BR374.4): the reviews are neutral data (no interactive blue); NOT-READY takes the "bad"
 * meaning colour and the findings the "caution" one (status low, the warning text's range).
 * var() references that follow the theme; the values are in semantic-colors.css.
 */
export const QUALITY_COLORS = {
  reviews: 'var(--atlas-g-data-neutral)',
  notReady: semanticColor('delta.bad').graphic,
  findings: semanticColor('verdict.unverified').graphic,
} as const;

const bucketText = (b: QualityBucket): string =>
  b.bucketStart === b.bucketEnd ? b.bucketStart : `${b.bucketStart} ~ ${b.bucketEnd}`;

function Bars({ data }: { data: QualityAnalytics }) {
  const t = useT();
  const colors = QUALITY_COLORS;
  const max = Math.max(
    1,
    ...data.buckets.map((b) =>
      Math.max(b.reviews, b.findingsMajor + b.findingsMinor + b.findingsCritical + b.findingsOther),
    ),
  );
  const bar = (value: number, color: string) => (
    <div
      aria-hidden="true"
      style={{
        inlineSize: `${(value / max) * 100}%`,
        minInlineSize: value > 0 ? '2px' : 0,
        blockSize: '10px',
        backgroundColor: color,
      }}
    />
  );
  return (
    <SpaceBetween size="s">
      {data.buckets.map((b) => {
        const findings = b.findingsCritical + b.findingsMajor + b.findingsMinor + b.findingsOther;
        const label = t('u8.quality.bar', {
          bucket: bucketText(b),
          reviews: b.reviews,
          notReady: b.notReady,
          critical: b.findingsCritical,
          major: b.findingsMajor,
          minor: b.findingsMinor,
          other: b.findingsOther,
        });
        return (
          <div key={b.bucketStart} role="img" aria-label={label} data-testid="u8-quality-bar">
            <Box variant="small" fontSize="body-s">
              {label}
            </Box>
            <div style={{ inlineSize: '320px' }}>
              {bar(b.reviews, colors.reviews)}
              {bar(b.notReady, colors.notReady)}
              {bar(findings, colors.findings)}
            </div>
          </div>
        );
      })}
    </SpaceBetween>
  );
}

export function QualityTab({ data }: { data: QualityAnalytics }) {
  const t = useT();
  return (
    <SpaceBetween size="l">
      <div data-testid="u8-quality">
        <Table<QualityBucket>
          variant="container"
          header={
            <Header
              variant="h2"
              description={t(data.granularity === 'week' ? 'u8.quality.week' : 'u8.quality.month')}
            >
              {t('u8.quality.title')}
            </Header>
          }
          items={[...data.buckets]}
          trackBy="bucketStart"
          // U46 (BR461.1): the empty-state kit, today's sentence as its title.
          empty={
            <LazyEmptyState
              place="reports.quality"
              fallback={t('u8.quality.empty')}
              testId="u8-quality-empty"
            />
          }
          columnDefinitions={[
            { id: 'bucket', header: t('u8.quality.bucket'), isRowHeader: true, cell: bucketText },
            // U38 (BR384.2): the six counts are end-aligned number columns.
            numberColumn({
              id: 'reviews',
              header: t('u8.quality.reviews'),
              cell: (b) => b.reviews,
            }),
            numberColumn({
              id: 'notReady',
              header: t('u8.quality.notReady'),
              cell: (b) => <span data-testid="u8-quality-not-ready">{b.notReady}</span>,
            }),
            numberColumn({
              id: 'critical',
              header: t('u8.quality.critical'),
              cell: (b) => b.findingsCritical,
            }),
            numberColumn({
              id: 'major',
              header: t('u8.quality.major'),
              cell: (b) => <span data-testid="u8-quality-major">{b.findingsMajor}</span>,
            }),
            numberColumn({
              id: 'minor',
              header: t('u8.quality.minor'),
              cell: (b) => <span data-testid="u8-quality-minor">{b.findingsMinor}</span>,
            }),
            numberColumn({
              id: 'other',
              header: t('u8.quality.other'),
              cell: (b) => b.findingsOther,
            }),
          ]}
        />
      </div>
      {data.buckets.length > 0 && <Bars data={data} />}
      <Box data-testid="u8-quality-coverage">{t('u8.quality.coverage')}</Box>
    </SpaceBetween>
  );
}
