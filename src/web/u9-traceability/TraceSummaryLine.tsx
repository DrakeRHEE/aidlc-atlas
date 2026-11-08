// U9 TraceSummaryLine (C26 slot intent.detail.traceSummary; BR93.3; AC5.1.2): the three gauges
// and the broken links as one line ("상위 FR 6/7 · 하위 FR 21/24 · NFR Met 40/44 · 끊김 2") with
// [추적 탭에서 보기] (?tab=trace, in place like a tab change). Without trace records: "추적 정보
// 없음"; a failed C15: "불러오지 못함" in this place only.
// U18 (BR118.3): the hand-drawn key-label card shape renders through the shared MetricCard
// frame - the gauges line is the value row and the tab link sits below it; the trace numbers,
// state wording (U20's) and every test id are unchanged.
import Link from '@cloudscape-design/components/link';
import Spinner from '@cloudscape-design/components/spinner';
import { useCallback } from 'react';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { replaceLocation } from '../app-shell/router.ts';
import { MetricCard } from '../app-shell/visual/index.ts';
import { fetchTrace, traceTabHref, useLoad } from './api.ts';
import { summaryText } from './tree-model.ts';

export function TraceSummaryLine({ context }: SlotProps) {
  const t = useT();
  const intentKey = context.intentKey ?? '';
  const load = useCallback(() => fetchTrace(intentKey), [intentKey]);
  const trace = useLoad(`trace:${intentKey}`, load);
  const href = traceTabHref(intentKey);
  let body;
  let link = null;
  if (trace.phase === 'loading') body = <Spinner />;
  else if (trace.phase === 'error')
    body = <span data-testid="u9-summary-failed">{t('u9.failed')}</span>;
  else if (!trace.value.hasTrace) body = <span data-testid="u9-summary-none">{t('u9.none')}</span>;
  else {
    // U20 (BR124.4-BR124.5): while not-yet the value row carries the waiting wording - the
    // summaryText variant without the broken term; the link below stays. Other states unchanged.
    const { gauges, brokenCount, traceState } = trace.value;
    const ratio = (g: { numerator: number; denominator: number }) =>
      `${g.numerator}/${g.denominator}`;
    body = (
      <span data-testid="u9-summary-text">
        {traceState === 'not-yet'
          ? t('u9.summary.textNotYet', {
              top: ratio(gauges.topFr),
              sub: ratio(gauges.subFr),
              nfr: ratio(gauges.nfr),
            })
          : summaryText(t, gauges, brokenCount)}
      </span>
    );
    link = (
      <Link
        href={href}
        onFollow={(event) => {
          event.preventDefault();
          replaceLocation(href);
        }}
        data-testid="u9-summary-link"
      >
        {t('u9.summary.link')}
      </Link>
    );
  }
  return (
    <div data-testid="u9-summary">
      <MetricCard label={t('u9.summary.label')} value={body}>
        {link}
      </MetricCard>
    </div>
  );
}
