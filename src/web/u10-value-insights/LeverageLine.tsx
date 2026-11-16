// U24 summary-tab leverage (BR226.1, BR227.1; US1.3; AC1.3.2, AC1.2.3, AC10.3.1) from that
// intent's own C40 answer (the slot owner passes context.intentKey).
// U40 (BR402.3 with its change line, BR402.7; NFR1.402, NFR3.402; performance-design.md section
// 4): two parts of one C40 request (useValueInsights shares it by key).
//   LeverageCell - place intent.detail.leverage, one cell of the KPI row: label "지렛대", the
//                  multiplier "×4.1" as the metric number, "사람 1.4h → 5.7h (0.2일) 분량" as
//                  its secondary line. Every state keeps the cell shape: loading is the grey
//                  number bar; no leverage or an unknown intent (404) is "—" with "정보 없음";
//                  another failure is "—" with the failure wording and [다시 시도], after which
//                  (only then) the focus moves to the cell's label once the next state is drawn.
//   ScaleLine    - place intent-summary.extra-line, the line right under the KPI row: the
//                  scale pieces ("완료 단위 7 · 상위 FR 15/16 · NFR Met 272"), each left out on its
//                  own when absent; no line at all without any (or while loading / failed).
import Box from '@cloudscape-design/components/box';
import { useEffect, useRef } from 'react';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { ValueSkeleton } from '../app-shell/visual/index.ts';
import { FailedInPlace, LeverageCellFrame } from './boundary.tsx';
import { joinPieces, leverageCell, scalePieces } from './insights-view.ts';
import { useValueInsights } from './use-value-insights.ts';

function CellFor({ intentKey }: { intentKey: string }) {
  const t = useT();
  const { lang } = useShell();
  const state = useValueInsights(intentKey);
  const retried = useRef(false);
  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!retried.current || state.status === 'loading') return;
    retried.current = false;
    label.current?.focus();
  });
  const none = <span data-testid="u10-leverage-none">{t('u10.value.leverage.none')}</span>;
  if (state.status === 'loading') {
    return <LeverageCellFrame value={<ValueSkeleton busyLabel={t('u10.value.loading')} />} />;
  }
  if (state.status === 'error') {
    const retry = () => {
      retried.current = true;
      state.retry();
    };
    return (
      <LeverageCellFrame
        labelRef={label}
        value="—"
        secondary={
          state.notFound ? none : <FailedInPlace testId="u10-leverage" retry={retry} compact />
        }
      />
    );
  }
  const cell = leverageCell(state.data.leverage, t, lang);
  return (
    <div data-testid="u10-leverage-cell">
      <LeverageCellFrame
        labelRef={label}
        value={cell?.multiplier ?? '—'}
        secondary={cell === null ? none : cell.hours}
        testIds={{ value: 'u10-leverage', secondary: 'u10-leverage-hours' }}
      />
    </div>
  );
}

export function LeverageCell({ context }: SlotProps) {
  const intentKey = context.intentKey ?? '';
  // Without an intent there is nothing of its own to show (and no request).
  if (intentKey === '') return null;
  return <CellFor intentKey={intentKey} />;
}

function ScaleFor({ intentKey }: { intentKey: string }) {
  const t = useT();
  const { lang } = useShell();
  const state = useValueInsights(intentKey);
  if (state.status !== 'loaded') return null;
  const scale = joinPieces(scalePieces(state.data.scale, 'intent', t, lang));
  if (scale === null) return null;
  return (
    <Box variant="small" color="text-body-secondary" data-testid="u10-leverage-scale">
      {scale}
    </Box>
  );
}

export function ScaleLine({ context }: SlotProps) {
  const intentKey = context.intentKey ?? '';
  if (intentKey === '') return null;
  return <ScaleFor intentKey={intentKey} />;
}
