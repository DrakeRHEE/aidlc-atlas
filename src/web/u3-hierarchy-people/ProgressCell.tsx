// U14 completed-intent progress (BR101.1, NFR6.51, performance-design.md section 2): one C29
// request for the complete rows on show (no request when there are none), asked again when the
// snapshot changes (dataVersion). An answer counts only while the keys it was asked for are the
// keys shown now, so a late answer for an earlier page or filter is dropped. A failed request
// leaves the complete rows at "✓ 완료" with no numbers and no notice. Used by the intent table
// (the intent list and the team detail) and by U1's intent detail header (the intent detail
// screen and the detail inside the explorer).
import Box from '@cloudscape-design/components/box';
import { useEffect, useState } from 'react';
import type { IntentProgress } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { fetchIntentProgress } from './api.ts';
import { progressKeys, sameKeySet, stageCellText } from './list-model.ts';

type ProgressRow = { readonly intentKey: string; readonly status: string };

interface Answer {
  readonly keys: readonly string[];
  readonly byKey: ReadonlyMap<string, IntentProgress>;
}

const NONE: ReadonlyMap<string, IntentProgress> = new Map();

/** The C29 rows of the complete rows shown, by intentKey (empty until and unless they come). */
export function useIntentProgress(
  rows: readonly ProgressRow[],
): ReadonlyMap<string, IntentProgress> {
  const { dataVersion } = useShell();
  const keys = progressKeys(rows);
  const joined = keys.join(',');
  const [answer, setAnswer] = useState<Answer | null>(null);
  useEffect(() => {
    if (joined === '') return undefined;
    const asked = joined.split(',');
    let active = true;
    fetchIntentProgress(asked).then(
      (res) => {
        if (active)
          setAnswer({ keys: asked, byKey: new Map(res.data.map((p) => [p.intentKey, p])) });
      },
      (err: unknown) => {
        // NFR6.51: no numbers and no notice; only the error name goes to the console.
        if (!active) return;
        console.warn('u14-progress-failed', err instanceof Error ? err.name : 'unknown');
        setAnswer({ keys: asked, byKey: NONE });
      },
    );
    return () => {
      active = false;
    };
  }, [joined, dataVersion]);
  return answer !== null && keys.length > 0 && sameKeySet(answer.keys, keys) ? answer.byKey : NONE;
}

/** The "current stage" cell: "✓ 완료 · 끝난 단계 n / m", "✓ 완료", the stage name or "—". */
export function ProgressCell(props: {
  readonly row: { readonly status: string; readonly currentStage: string | null };
  readonly progress: IntentProgress | undefined;
}) {
  const t = useT();
  const { lang } = useShell();
  return (
    <Box variant="span" data-testid="intent-progress">
      {stageCellText(props.row, props.progress, lang, t('u1.dash'))}
    </Box>
  );
}
