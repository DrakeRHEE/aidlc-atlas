// U32 organization count line of the dashboard (C59 dashboard.lead-anomalies; BR326.1,
// BR322.3; reliability-design.md R8). One line: "특이점 n건 · 높음 k", "특이점 0건" or
// "특이점: 읽지 못함", with " · 일부 읽지 못함" when part of the sources could not be read, and
// a link to the team list. It reads `total`, `counts` and `readState` only, so the server's
// answer limit never changes it. A failure stays in this line (text + retry); the lead sentence,
// the hero and the cards around it are untouched.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import type { AnomalyList } from '../../shared/contracts/index.ts';
import { followHandler } from '../app-shell/router.ts';
import type { Translate } from '../app-shell/messages.ts';
import { usePartT } from './part-messages.ts';
import { useAnomalies } from './use-anomalies.ts';

/** The team list (the organization explorer). */
export const TEAMS_HREF = '/explore';

/** The count line's words for an answer (BR326.1). */
export function countText(t: Translate, list: AnomalyList): string {
  if (list.readState === 'unreadable') return t('u11.anomalies.count.unreadable');
  const high = list.counts?.high ?? list.items.filter((a) => a.severity === 'high').length;
  const base =
    list.total === 0
      ? t('u11.anomalies.count.none')
      : t('u11.anomalies.count.some', { total: list.total, high });
  return list.readState === 'partial' ? `${base} · ${t('u11.anomalies.count.partial')}` : base;
}

export function AnomalyCount() {
  const t = usePartT();
  const { value, failed, reload } = useAnomalies(null);
  let line;
  if (failed) {
    line = (
      <>
        <Box data-testid="anomaly-count-failed">{t('u11.anomalies.failed')}</Box>
        <Button onClick={reload} data-testid="anomaly-count-retry">
          {t('u11.anomalies.retry')}
        </Button>
      </>
    );
  } else {
    line = (
      <>
        <Box data-testid="anomaly-count-text" data-state={value?.readState ?? 'loading'}>
          {value === null ? t('u11.anomalies.count.loading') : countText(t, value)}
        </Box>
        {value !== null && (
          <Link href={TEAMS_HREF} onFollow={followHandler(TEAMS_HREF)}>
            {t('u11.anomalies.count.link')}
          </Link>
        )}
      </>
    );
  }
  return (
    <div data-testid="anomaly-count" aria-live="polite">
      <SpaceBetween direction="horizontal" size="s" alignItems="center">
        {line}
      </SpaceBetween>
    </div>
  );
}
