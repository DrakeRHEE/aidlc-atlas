// U9 TraceSummaryLine (C26 slot intent.detail.traceSummary; BR93.3; AC5.1.2): the three gauges
// and the broken links of an intent, with the way to its trace tab (?tab=trace, in place like a
// tab change). Without trace records: "추적 정보 없음"; a failed C15: "불러오지 못함" in this
// place only.
// U18 (BR118.3): drawn through the shared MetricCard frame.
// U40 (BR402.4 with its change line, BR402.7; AC9.4.1-AC9.4.3; NFR3.402): one cell of the intent
// detail's KPI row - the label "추적" is the trace tab link (while there is a trace), the number
// is the top FR ratio with its unit "상위 FR", and ONE secondary line holds the other three
// values ("하위 FR 21/24 · NFR Met 40/44 · 끊김 2"; U20 not-yet: "… · 아직 추적 전"). The four
// values and their meanings are unchanged. Every state keeps the cell shape: loading is the
// grey number bar, no trace records and a failure put "—" in the number place and their wording
// in the secondary line, the failure with [다시 시도]. After [다시 시도] - and only then - the
// focus moves to the cell's label once the next state is drawn.
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { replaceLocation } from '../app-shell/router.ts';
import { MetricCard, ValueSkeleton } from '../app-shell/visual/index.ts';
import { fetchTrace, traceTabHref, useLoad } from './api.ts';
import { summaryCell } from './tree-model.ts';

export function TraceSummaryLine({ context }: SlotProps) {
  const t = useT();
  const intentKey = context.intentKey ?? '';
  const load = useCallback(() => fetchTrace(intentKey), [intentKey]);
  const trace = useLoad(`trace:${intentKey}`, load);
  const href = traceTabHref(intentKey);
  const retried = useRef(false);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!retried.current || trace.phase === 'loading') return;
    retried.current = false;
    label.current?.focus();
  });
  // The same dash in both languages (no message of its own).
  let number: ReactNode = '—';
  let secondary: ReactNode = null;
  let unit: string | undefined;
  let linked = false;
  if (trace.phase === 'loading') number = <ValueSkeleton busyLabel={t('u9.loading')} />;
  else if (trace.phase === 'error') {
    secondary = (
      <>
        <span data-testid="u9-summary-failed">{t('u9.failed')}</span>{' '}
        <button
          type="button"
          className="atlas-inline-action"
          onClick={() => {
            retried.current = true;
            trace.retry();
          }}
          data-testid="u9-summary-retry"
        >
          {t('u9.retry')}
        </button>
      </>
    );
  } else if (!trace.value.hasTrace) {
    secondary = <span data-testid="u9-summary-none">{t('u9.none')}</span>;
  } else {
    const { gauges, brokenCount, traceState } = trace.value;
    const cell = summaryCell(t, gauges, brokenCount, traceState);
    number = cell.top;
    unit = t('u9.summary.topUnit');
    secondary = <span data-testid="u9-summary-text">{cell.rest}</span>;
    linked = true;
  }
  return (
    <div data-testid="u9-summary">
      <MetricCard
        label={
          <span ref={label} tabIndex={-1}>
            {t('u9.summary.label')}
          </span>
        }
        value={number}
        {...(unit === undefined ? {} : { unit })}
        secondary={secondary}
        numberSize="metric"
        secondaryLines={2}
        testids={{ value: 'u9-summary-top', ...(linked ? { link: 'u9-summary-link' } : {}) }}
        {...(linked
          ? {
              href,
              onFollow: (event: CustomEvent) => {
                event.preventDefault();
                replaceLocation(href);
              },
            }
          : {})}
      />
    </div>
  );
}
