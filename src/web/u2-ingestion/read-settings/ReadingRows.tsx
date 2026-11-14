// U31 reading rows (BR317.2, frontend-components.md 1-4; the lazy part of the reading notice,
// NFR8.312): one line per source still being read - its id, a named meter of the bytes read
// (the VisualKit GaugeCell: role="meter" named by the source id, no meter without a name) and the
// file count; without any byte found only the file count (no division by zero) - and the time
// of the data on the screen when it is older. The GaugeCell replaced the Cloudscape ProgressBar
// app-wide in U38; the ProgressBar alone would have been 3.1 KB gzip, over this chunk's limit.
// The values change every second, so the rows are not a live region: the meter carries them.
import Box from '@cloudscape-design/components/box';
import SpaceBetween from '@cloudscape-design/components/space-between';
import type { ReadProgress } from '../../../shared/contracts/index.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { formatDateTime, GaugeCell } from '../../app-shell/visual/index.ts';
import { useReadT } from './messages.ts';

export interface ReadingRowsProps {
  readonly progress: readonly ReadProgress[];
  /** UTC ISO 8601 of the oldest shown data still being read; null when none is older. */
  readonly shownAt: string | null;
}

export default function ReadingRows({ progress, shownAt }: ReadingRowsProps) {
  const t = useReadT();
  const { lang } = useShell();
  return (
    <div aria-live="off" data-testid="u2-reading-rows">
      <SpaceBetween size="xs">
        {progress.map((p) => (
          <div key={p.sourceId} data-testid="u2-reading-row">
            <SpaceBetween size="xs" direction="horizontal" alignItems="center">
              <Box variant="strong">{p.sourceId}</Box>
              {p.bytesSeen > 0 && (
                <GaugeCell
                  numerator={Math.min(p.bytesDone, p.bytesSeen)}
                  denominator={p.bytesSeen}
                  label={p.sourceId}
                />
              )}
              <Box color="text-body-secondary" data-testid="u2-reading-files">
                {t('u2.read.files', { done: p.filesDone, seen: p.filesSeen })}
              </Box>
            </SpaceBetween>
          </div>
        ))}
        {shownAt !== null && (
          <Box variant="small" color="inherit" data-testid="u2-reading-shown">
            {t('u2.read.shown', {
              time: formatDateTime(shownAt, lang, Intl.DateTimeFormat().resolvedOptions().timeZone),
            })}
          </Box>
        )}
      </SpaceBetween>
    </div>
  );
}
