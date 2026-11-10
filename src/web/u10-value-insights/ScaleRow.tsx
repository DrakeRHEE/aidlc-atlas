// U24 output-scale row of the folded "자세한 숫자", place dashboard.detailed.scale-row (BR226.2,
// BR227.1; US1.2; AC1.2.1, AC1.2.3): "결과물 규모: 완료 인텐트 6 · 완료 단위 21 · 상위 FR 15/16 ·
// 하위 FR 66/67 · NFR Met 272" from the organization C40 answer the other value parts share,
// each piece left out on its own when absent, and "시험 N · 커버리지 p%" at the end when the
// server has test metrics. web-u3 only gives the place (it never imports this unit); the row is
// not one of the section heading's counted cards (FD review R-10).
import Box from '@cloudscape-design/components/box';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { FailedInPlace, PlaceSkeleton } from './boundary.tsx';
import { joinPieces, scalePieces } from './insights-view.ts';
import { useValueInsights } from './use-value-insights.ts';

export function ScaleRow(_props: SlotProps) {
  const t = useT();
  const { lang } = useShell();
  const state = useValueInsights(null);
  if (state.status === 'loading') return <PlaceSkeleton kind="line" />;
  if (state.status === 'error') {
    return <FailedInPlace testId="u10-scale" retry={state.retry} />;
  }
  const text = joinPieces(scalePieces(state.data.scale, 'org', t, lang));
  if (text === null) return null;
  return (
    <div data-testid="u10-scale-row">
      <Box variant="p">
        <Box variant="span" fontWeight="bold">
          {t('u10.value.scale.label')}
        </Box>
        {': '}
        <span data-testid="u10-scale-text">{text}</span>
      </Box>
    </div>
  );
}
