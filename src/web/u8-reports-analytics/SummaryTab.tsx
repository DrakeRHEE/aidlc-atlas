// Summary tab (W34, W35; BR62, BR63, NFR7.18, NFR10.10): the report area - header line (title,
// period, time zone, data mode, generated at), five number cards and the organization table
// with the footnotes - and the four export buttons outside it. PDF and PNG draw the report
// area (render.ts, loaded with import() on the first press); Markdown and CSV are made from
// the same PeriodSummary without asking the server again. A failed export starts no download
// and shows an error notice; a finished one is announced. U13 (BR98.1) adds the lazy report
// charts place under it (ReportChartsSlot.tsx), also when the period has no activity.
// U41 (BR411.1, BR411.2, BR412.1, BR412.3; NFR3.412): the four buttons become one ButtonDropdown
// "내보내기" whose state stays here; it and the hidden live line are drawn into the page head's
// place (ExportSlotContext, a portal) - or here, above the report area, when there is no place.
// The menu is off without activity (and while the summary loads or failed, ReportsPage), loading
// while a file is made, and after an export the focus goes back to it when it was lost. The
// period cards are metric-size numbers in five 160 px-wide columns (the skeleton too), and the
// stack gap is l (20 px).
// U45 (BR451.1, BR454.1): the C59 place reports.org-briefing at the bottom of the report area (so
// PDF and PNG take it); its section reaches the Markdown export through SlotProps.onSection.
import Box from '@cloudscape-design/components/box';
import ButtonDropdown, {
  type ButtonDropdownProps,
} from '@cloudscape-design/components/button-dropdown';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import LiveRegion from '@cloudscape-design/components/live-region';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';
import type {
  OrgSummaryRow,
  PeriodSummary,
  ReportExportSection,
} from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { MetricCard, numberColumn, Skeleton } from '../app-shell/visual/index.ts';
import { NumberSlot, useSlot } from '../u3-hierarchy-people/slots.tsx';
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

/** U41 (BR411.1): the page head's place of the export menu; null draws the menu in the tab. */
export const ExportSlotContext = createContext<HTMLElement | null>(null);

/** The menu in the page head's place when there is one, else where the caller puts `inline`. */
function useExportPlace(node: ReactNode): { portal: ReactNode; inline: ReactNode } {
  const slot = useContext(ExportSlotContext);
  return slot ? { portal: createPortal(node, slot), inline: null } : { portal: null, inline: node };
}

function ExportMenu({
  disabled,
  busy,
  onExport,
  menuRef,
}: {
  disabled: boolean;
  busy: boolean;
  onExport?(format: ExportFormat): void;
  menuRef?: Ref<ButtonDropdownProps.Ref>;
}) {
  const t = useT();
  return (
    <ButtonDropdown
      ref={menuRef}
      data-testid="u8-export"
      items={EXPORT_FORMATS.map((id) => ({ id, text: t(`u8.export.${id}`) }))}
      disabled={disabled}
      loading={busy}
      loadingText={t('u8.export.busy')}
      onItemClick={({ detail }) => onExport?.(detail.id as ExportFormat)}
    >
      {t('u8.export.label')}
    </ButtonDropdown>
  );
}

/** U41 (BR411.1): the menu, off, while the summary loads or failed (ReportsPage). */
export function DisabledExport() {
  const { portal, inline } = useExportPlace(<ExportMenu disabled busy={false} />);
  return (
    <>
      {portal}
      {inline}
    </>
  );
}

/** U14 (BR103.1): a report number is the shared card; the earlier test ids stay. */
function Card(props: { label: string; value: string; testId: string; extra?: string }) {
  return (
    <MetricCard
      label={props.label}
      value={props.value}
      {...(props.extra ? { secondary: props.extra } : {})}
      testids={{ root: props.testId, value: `${props.testId}-value` }}
      // U41 (BR412.1, 2.2 table): the period summary is the metric step.
      numberSize="metric"
    />
  );
}

/** U41 (BR412.1): five columns of at least 160 px (Cloudscape takes 5 only with a minimum). */
const SUMMARY_COLUMNS = { columns: 5, minColumnWidth: 160, variant: 'text-grid' } as const;

/** U14 (BR103.2): the five card places while the summary loads. */
export function SummarySkeleton() {
  const t = useT();
  return (
    <div data-testid="u8-summary-skeleton">
      <ColumnLayout {...SUMMARY_COLUMNS}>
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
      <ColumnLayout {...SUMMARY_COLUMNS}>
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
  // U45 (BR451.1, BR454.1; PD-3, ADR-U45-1): the org briefing place at the bottom of the report
  // area (u11 fills it; web-u8 never imports u11) hands its section up through onSection - kept in
  // a ref, so the screen is not drawn again and the Markdown export stays synchronous.
  const filled = useSlot('reports.org-briefing') !== null;
  const section = useRef<ReportExportSection | null>(null);
  const onSection = useCallback((s: ReportExportSection | null) => {
    section.current = s;
  }, []);
  // U41 (NFR3.412): the menu is off while loading, so its focus can drop to the body; after
  // every export (done or failed) it comes back when nothing else took it. An effect runs only
  // while this tab is drawn, so another tab is never focused into.
  const menu = useRef<ButtonDropdownProps.Ref>(null);
  const [finished, setFinished] = useState(0);
  useEffect(() => {
    if (finished === 0) return;
    const active = document.activeElement;
    if (active === null || active === document.body) menu.current?.focus();
  }, [finished]);

  async function makeBlob(format: ExportFormat): Promise<Blob> {
    if (format === 'csv') return new Blob([summaryCsv(t, summary)], { type: MIME_TYPES.csv });
    if (format === 'markdown') {
      const text = summaryMarkdown(t, summary, {
        selfIncluded: props.selfIncluded,
        // U45: no place (or an empty period, which draws none) adds nothing.
        briefing: !filled || !summary.hasActivity ? undefined : section.current,
      });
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
      setFinished((n) => n + 1);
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

  // U41 (BR411.1, BR412.3): the menu and its hidden live line, in the page head's place (so
  // neither adds a gap to the stack nor goes into a picture export) or above the report area.
  const { portal, inline } = useExportPlace(
    summary.hasActivity ? (
      <>
        <ExportMenu
          menuRef={menu}
          disabled={false}
          busy={busy !== null}
          onExport={(f) => void exportAs(f)}
        />
        <div data-testid="u8-export-live">
          <LiveRegion hidden>{announcement}</LiveRegion>
        </div>
      </>
    ) : (
      <ExportMenu disabled busy={false} />
    ),
  );

  if (!summary.hasActivity) {
    return (
      <>
        {portal}
        <SpaceBetween size="l">
          {inline}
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
            </SpaceBetween>
          </Container>
          {charts}
        </SpaceBetween>
      </>
    );
  }
  return (
    <>
      {portal}
      <SpaceBetween size="l">
        {inline}
        <Container>
          <div ref={area} data-testid="u8-report-area" style={{ backgroundColor: 'inherit' }}>
            <ReportArea {...props} />
            {filled && (
              <Box padding={{ top: 'l' }}>
                <NumberSlot
                  id="reports.org-briefing"
                  context={{ timeZone: summary.period.timeZone }}
                  onSection={onSection}
                />
              </Box>
            )}
          </div>
        </Container>
        {charts}
      </SpaceBetween>
    </>
  );
}
