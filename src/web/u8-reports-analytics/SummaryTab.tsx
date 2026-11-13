// Summary tab (W34, W35; BR62, BR63, NFR7.18, NFR10.10): the report area - header line (title,
// period, time zone, data mode, generated at), five number cards and the organization table
// with the footnotes - and the four export buttons outside it. PDF and PNG draw the report
// area (render.ts, loaded with import() on the first press); Markdown and CSV are made from
// the same PeriodSummary without asking the server again. A failed export starts no download
// and shows an error notice; a finished one is announced. U13 (BR98.1) adds the lazy report
// charts place under it (ReportChartsSlot.tsx), also when the period has no activity.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import LiveRegion from '@cloudscape-design/components/live-region';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useRef, useState } from 'react';
import type { OrgSummaryRow, PeriodSummary } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { MetricCard, numberColumn, Skeleton } from '../app-shell/visual/index.ts';
import { summaryCsv } from './export/csv.ts';
import { downloadBlob } from './export/download.ts';
import {
  EXPORT_FORMATS,
  exportFileName,
  MIME_TYPES,
  type ExportFormat,
} from './export/filename.ts';
import { summaryMarkdown } from './export/markdown.ts';
import { pushExportNotice } from './export-notices.tsx';
import { ReportChartsSlot } from './ReportChartsSlot.tsx';
import { costText, dataModeText, dateTimeText, hoursText, orgText } from './format.ts';

export interface SummaryTabProps {
  readonly summary: PeriodSummary;
  /** U7 selfIncluded: this repository's own records are in the sample. */
  readonly selfIncluded: boolean;
}

/** U14 (BR103.1): a report number is the shared card; the earlier test ids stay. */
function Card(props: { label: string; value: string; testId: string; extra?: string }) {
  return (
    <MetricCard
      label={props.label}
      value={props.value}
      {...(props.extra ? { secondary: props.extra } : {})}
      testids={{ root: props.testId, value: `${props.testId}-value` }}
    />
  );
}

/** U14 (BR103.2): the five card places while the summary loads. */
export function SummarySkeleton() {
  const t = useT();
  return (
    <div data-testid="u8-summary-skeleton">
      <ColumnLayout columns={5} variant="text-grid">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} shape="card" busyLabel={t('u8.loading')} />
        ))}
      </ColumnLayout>
    </div>
  );
}

function ReportArea({ summary, selfIncluded }: SummaryTabProps) {
  const t = useT();
  const { totals } = summary;
  const zone = summary.period.timeZone;
  return (
    <SpaceBetween size="m">
      <div data-testid="u8-report-header">
        <Box variant="h2">{t('u8.summary.title')}</Box>
        <Box variant="p">
          {t('u8.header.period')} {summary.period.from} ~ {summary.period.to} ·{' '}
          {t('u8.header.timeZone')} {zone} · {t('u8.header.data')}{' '}
          <span data-testid="u8-report-mode">{dataModeText(t, summary.dataMode)}</span> ·{' '}
          {t('u8.header.generatedAt')} {dateTimeText(summary.generatedAt, zone)}
        </Box>
        {summary.dataMode === 'demo' && selfIncluded && (
          <Box variant="small" data-testid="u8-report-self">
            {t('u7.notice.self')}
          </Box>
        )}
      </div>
      <ColumnLayout columns={5} variant="text-grid">
        <Card
          testId="u8-card-completed"
          label={t('u8.card.completed')}
          value={String(totals.completedIntents)}
        />
        <Card
          testId="u8-card-in-flight"
          label={t('u8.card.inFlight')}
          value={String(totals.inFlightIntents)}
        />
        <Card
          testId="u8-card-elapsed"
          label={t('u8.card.elapsed')}
          value={hoursText(t, totals.elapsedHours)}
          extra={t('u8.card.waitLine', { hours: hoursText(t, totals.waitHours) })}
        />
        <Card testId="u8-card-cost" label={t('u8.card.cost')} value={costText(t, totals.costUsd)} />
        <Card
          testId="u8-card-decisions"
          label={t('u8.card.decisions')}
          value={String(totals.decisionCount)}
        />
      </ColumnLayout>
      <div data-testid="u8-org-table">
        <Table<OrgSummaryRow>
          variant="embedded"
          header={<Header variant="h3">{t('u8.summary.byOrg')}</Header>}
          items={[...summary.byOrg]}
          trackBy="orgKey"
          columnDefinitions={[
            {
              id: 'org',
              header: t('u8.table.org'),
              isRowHeader: true,
              cell: (r) => <span data-testid="u8-org-name">{orgText(t, r.orgKey, r.orgName)}</span>,
            },
            // U38 (BR384.2): the six figures are end-aligned number columns.
            numberColumn({
              id: 'completed',
              header: t('u8.card.completed'),
              cell: (r) => r.metrics.completedIntents,
            }),
            numberColumn({
              id: 'inFlight',
              header: t('u8.card.inFlight'),
              cell: (r) => r.metrics.inFlightIntents,
            }),
            numberColumn({
              id: 'elapsed',
              header: t('u8.table.elapsed'),
              cell: (r) => hoursText(t, r.metrics.elapsedHours),
            }),
            numberColumn({
              id: 'wait',
              header: t('u8.table.wait'),
              cell: (r) => hoursText(t, r.metrics.waitHours),
            }),
            numberColumn({
              id: 'cost',
              header: t('u8.card.cost'),
              cell: (r) => costText(t, r.metrics.costUsd),
            }),
            numberColumn({
              id: 'decisions',
              header: t('u8.card.decisions'),
              cell: (r) => r.metrics.decisionCount,
            }),
          ]}
        />
      </div>
      <div data-testid="u8-footnotes">
        <Box variant="small" display="block">
          {t('u8.footnote.cost', { count: totals.costExcludedIntents })}
        </Box>
        <Box variant="small" display="block">
          {t('u8.footnote.inProgress')}
        </Box>
        {summary.completedWithoutTime > 0 && (
          <Box variant="small" display="block" data-testid="u8-footnote-without-time">
            {t('u8.footnote.withoutTime', { count: summary.completedWithoutTime })}
          </Box>
        )}
      </div>
    </SpaceBetween>
  );
}

export function SummaryTab(props: SummaryTabProps) {
  const t = useT();
  const area = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const { summary } = props;

  async function makeBlob(format: ExportFormat): Promise<Blob> {
    if (format === 'csv') return new Blob([summaryCsv(t, summary)], { type: MIME_TYPES.csv });
    if (format === 'markdown') {
      const text = summaryMarkdown(t, summary, { selfIncluded: props.selfIncluded });
      return new Blob([text], { type: MIME_TYPES.markdown });
    }
    const node = area.current;
    if (!node) throw new Error('the report area is not drawn');
    const { renderReport } = await import('./export/render.ts');
    return renderReport(node, format);
  }

  async function exportAs(format: ExportFormat): Promise<void> {
    setBusy(format);
    setAnnouncement('');
    try {
      const blob = await makeBlob(format);
      const fileName = exportFileName(summary.period, format);
      downloadBlob(blob, fileName);
      setAnnouncement(t('u8.export.done', { fileName }));
    } catch (err) {
      const name = err instanceof Error ? err.name : 'unknown';
      pushExportNotice(name === 'ExportTooTallError' ? 'u8.export.tooTall' : 'u8.export.failed');
      // NFR6.71: the format and the error name only, never the content.
      console.error('u8-export-failed', format, name);
    } finally {
      setBusy(null);
    }
  }

  // U13 (BR98.1): the change lines, sparklines and heatmap in their own lazy chunk, outside
  // the exported report area.
  const charts = (
    <ReportChartsSlot
      period={{ from: summary.period.from, to: summary.period.to }}
      timeZone={summary.period.timeZone}
    />
  );

  if (!summary.hasActivity) {
    return (
      <SpaceBetween size="m">
        <Container>
          <SpaceBetween size="s">
            {/* U13: an h2 element in the h3 look - the page heading is h1 and the chart
                headings below are h2 / h3 (axe heading-order). */}
            <Box variant="h3" tagOverride="h2" data-testid="u8-empty">
              {t('u8.empty.period')}
            </Box>
            {summary.totals.inFlightIntents > 0 && (
              <Box data-testid="u8-empty-in-flight">
                {t('u8.empty.inFlight', { count: summary.totals.inFlightIntents })}
              </Box>
            )}
            <ExportButtons busy={null} disabled onExport={() => undefined} />
          </SpaceBetween>
        </Container>
        {charts}
      </SpaceBetween>
    );
  }
  return (
    <SpaceBetween size="m">
      <ExportButtons busy={busy} disabled={false} onExport={(f) => void exportAs(f)} />
      <div data-testid="u8-export-live">
        <LiveRegion hidden>{announcement}</LiveRegion>
      </div>
      <Container>
        <div ref={area} data-testid="u8-report-area" style={{ backgroundColor: 'inherit' }}>
          <ReportArea {...props} />
        </div>
      </Container>
      {charts}
    </SpaceBetween>
  );
}

function ExportButtons(props: {
  busy: ExportFormat | null;
  disabled: boolean;
  onExport(format: ExportFormat): void;
}) {
  const t = useT();
  return (
    <div data-testid="u8-export-buttons" aria-label={t('u8.export.label')} role="group">
      <SpaceBetween size="xs" direction="horizontal">
        {EXPORT_FORMATS.map((format) => (
          <Button
            key={format}
            data-testid={`u8-export-${format}`}
            disabled={props.disabled || (props.busy !== null && props.busy !== format)}
            loading={props.busy === format}
            loadingText={t('u8.export.busy')}
            onClick={() => props.onExport(format)}
          >
            {t(`u8.export.${format}`)}
          </Button>
        ))}
      </SpaceBetween>
    </div>
  );
}
