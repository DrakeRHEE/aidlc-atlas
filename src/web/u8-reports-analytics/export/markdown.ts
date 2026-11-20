// Markdown export (BR63.2, BR63.5): the same header, the numbers and the organization table as
// the screen, with the screen's number shapes. Texts from the records (organization names) go
// through escapeMarkdownText; app-made values (dates, the time zone, numbers, screen words)
// are written as they are. Sample mode says so in the header, and the self-records note of U7
// follows when this repository's own records are mixed in.
// U45 (BR451.3, BR452.1, BR454.1; security-design.md SD-1): after the organization table, the
// org briefing section the report place handed over - every text of it (title, line names,
// texts, the evidence word) through escapeMarkdownText here and nowhere else, evidence ids only
// in the f-<n> shape, at most 24 lines; null (no section from the place) is the one entry line.
import type {
  PeriodSummary,
  ReportExportSection,
  SummaryMetrics,
} from '../../../shared/contracts/index.ts';
import type { Translate } from '../../app-shell/messages.ts';
import { costText, dataModeText, dateTimeText, hoursText, orgText } from '../format.ts';
import { escapeMarkdownText } from './escape.ts';

export interface MarkdownOptions {
  /** U7 selfIncluded: this app repository's own records are in the sample. */
  readonly selfIncluded: boolean;
  /**
   * U45: the org briefing section - undefined appends nothing (no place, or an empty period),
   * null the "could not load" line (the place handed nothing yet).
   */
  readonly briefing?: ReportExportSection | null;
}

/** SD-1: the server's fact id shape, at most four digits. */
const EVIDENCE_ID = /^f-[1-9]\d{0,3}$/;
/** SD-1: the most lines of a section (the place makes at most 20). */
export const SECTION_LINES_MAX = 24;

/** U45 (SD-1): the section's lines after the organization table. */
function sectionLines(t: Translate, section: ReportExportSection | null): string[] {
  if (section === null) return [`## ${escapeMarkdownText(t('u8.briefing.unavailable'))}`, ''];
  const word = escapeMarkdownText(section.evidenceWord);
  const lines = section.lines.slice(0, SECTION_LINES_MAX).map((l) => {
    const ids = l.evidenceIds.filter((id) => EVIDENCE_ID.test(id));
    const head = l.label === '' ? '' : `${escapeMarkdownText(l.label)}: `;
    const tail = ids.length === 0 ? '' : ` (${word}: ${ids.join(', ')})`;
    return `- ${head}${escapeMarkdownText(l.text)}${tail}`;
  });
  return [`## ${escapeMarkdownText(section.title)}`, '', ...lines, ''];
}

function metricLines(t: Translate, m: SummaryMetrics): string[] {
  return [
    `- ${t('u8.card.completed')}: ${m.completedIntents}`,
    `- ${t('u8.card.inFlight')}: ${m.inFlightIntents}`,
    `- ${t('u8.card.elapsed')}: ${hoursText(t, m.elapsedHours)} (${t('u8.card.waitShort')} ${hoursText(t, m.waitHours)})`,
    `- ${t('u8.card.cost')}: ${costText(t, m.costUsd)}`,
    `- ${t('u8.card.decisions')}: ${m.decisionCount}`,
  ];
}

function tableRow(cells: readonly string[]): string {
  return `| ${cells.join(' | ')} |`;
}

export function summaryMarkdown(t: Translate, s: PeriodSummary, options: MarkdownOptions): string {
  const header = [
    `# ${t('u8.summary.title')}`,
    '',
    `- ${t('u8.header.period')}: ${s.period.from} ~ ${s.period.to}`,
    `- ${t('u8.header.timeZone')}: ${s.period.timeZone}`,
    `- ${t('u8.header.data')}: ${dataModeText(t, s.dataMode)}`,
    `- ${t('u8.header.generatedAt')}: ${dateTimeText(s.generatedAt, s.period.timeZone)}`,
  ];
  if (s.dataMode === 'demo' && options.selfIncluded) header.push('', t('u7.notice.self'));
  const columns = [
    t('u8.table.org'),
    t('u8.card.completed'),
    t('u8.card.inFlight'),
    t('u8.table.elapsed'),
    t('u8.table.wait'),
    t('u8.card.cost'),
    t('u8.card.decisions'),
  ];
  const rows = s.byOrg.map((r) =>
    tableRow([
      escapeMarkdownText(orgText(t, r.orgKey, r.orgName)),
      String(r.metrics.completedIntents),
      String(r.metrics.inFlightIntents),
      hoursText(t, r.metrics.elapsedHours),
      hoursText(t, r.metrics.waitHours),
      costText(t, r.metrics.costUsd),
      String(r.metrics.decisionCount),
    ]),
  );
  return [
    ...header,
    '',
    `## ${t('u8.summary.numbers')}`,
    '',
    ...metricLines(t, s.totals),
    '',
    `## ${t('u8.summary.byOrg')}`,
    '',
    tableRow(columns),
    tableRow(columns.map(() => '---')),
    ...rows,
    '',
    ...(options.briefing === undefined ? [] : sectionLines(t, options.briefing)),
  ].join('\n');
}
