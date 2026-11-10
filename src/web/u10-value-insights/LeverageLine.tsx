// U24 summary-tab leverage line, place intent-summary.extra-line (BR226.1, BR227.1; US1.3;
// AC1.3.2, AC1.2.3, AC10.3.1): one line under the existing elapsed numbers of the intent detail -
// "사람 1.4h → 5.7h (0.2일) 분량 · ×4.1   완료 단위 7 · 상위 FR 15/16 · NFR Met 272" - from that
// intent's own C40 answer (the slot owner passes context.intentKey). The leverage piece is left
// out when it does not hold, the scale pieces one by one when absent, the whole line when both
// are; an unknown intent (404) leaves the line out, another failure says so in one line.
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { FailedInPlace, PlaceSkeleton } from './boundary.tsx';
import { joinPieces, leverageText, scalePieces } from './insights-view.ts';
import { useValueInsights } from './use-value-insights.ts';

function LineFor({ intentKey }: { intentKey: string }) {
  const t = useT();
  const { lang } = useShell();
  const state = useValueInsights(intentKey);
  if (state.status === 'loading') return <PlaceSkeleton kind="line" />;
  if (state.status === 'error') {
    // An unknown intent (404) leaves the line out; any other failure says so with a retry.
    if (state.notFound) return null;
    return <FailedInPlace testId="u10-leverage" retry={state.retry} />;
  }
  const leverage = leverageText(state.data.leverage, t, lang);
  const scale = joinPieces(scalePieces(state.data.scale, 'intent', t, lang));
  if (leverage === null && scale === null) return null;
  return (
    <div data-testid="u10-leverage-line">
      <SpaceBetween size="l" direction="horizontal">
        {leverage !== null && <span data-testid="u10-leverage">{leverage}</span>}
        {scale !== null && <span data-testid="u10-leverage-scale">{scale}</span>}
      </SpaceBetween>
    </div>
  );
}

export function LeverageLine({ context }: SlotProps) {
  const intentKey = context.intentKey ?? '';
  // Without an intent there is nothing of its own to show (and no request).
  if (intentKey === '') return null;
  return <LineFor intentKey={intentKey} />;
}
