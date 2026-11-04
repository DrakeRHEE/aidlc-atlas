// Export file names (BR63.5): atlas-summary-<from>_<to>.<pdf|png|md|csv>.
import type { ReportPeriodRange } from '../../../shared/contracts/index.ts';

export const EXPORT_FORMATS = ['pdf', 'png', 'markdown', 'csv'] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

const EXTENSIONS: Readonly<Record<ExportFormat, string>> = {
  pdf: 'pdf',
  png: 'png',
  markdown: 'md',
  csv: 'csv',
};

export const MIME_TYPES: Readonly<Record<ExportFormat, string>> = {
  pdf: 'application/pdf',
  png: 'image/png',
  markdown: 'text/markdown;charset=utf-8',
  csv: 'text/csv;charset=utf-8',
};

export function exportFileName(
  period: Pick<ReportPeriodRange, 'from' | 'to'>,
  format: ExportFormat,
): string {
  return `atlas-summary-${period.from}_${period.to}.${EXTENSIONS[format]}`;
}
