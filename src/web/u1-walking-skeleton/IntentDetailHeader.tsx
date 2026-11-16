// Intent detail header (W4 step 5): name, plan, status, current stage, start time and the
// per-phase progress. Later units add their own sections below (C13 slots).
// U14 (BR101.1, BR101.2): a complete intent's "current stage" shows "✓ 완료 · 끝난 단계 n / m"
// from C29 (one key), the same cell the intent table uses, on both the intent detail screen
// and the detail inside the explorer; the start time is in the app language.
// U40 (BR401.1-BR401.4, US9.3): the card holds one 4-column key-value row and the phase strip;
// its wrapper carries the test id intent-detail-header-card (the measured card, AC9.3.2).
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useMemo } from 'react';
import type { IntentDetail } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { useShell } from '../app-shell/shell-context.tsx';
import { ProgressCell, useIntentProgress } from '../u3-hierarchy-people/ProgressCell.tsx';
import { formatDateTime } from './format.ts';
import { PhaseStrip } from './PhaseStrip.tsx';
import { StatusLabel } from './StatusLabel.tsx';

/**
 * U38 (BR381.2, functional-spec.md section 3): with `pageDescription` the intent name is the
 * page head - the shared PageHeader h1 with that one-line description - drawn above the
 * key-value container (outside it) on the intent detail screen. Without it (the explorer's
 * detail panel) the container keeps its own titled header as before.
 */
export function IntentDetailHeader({
  intent,
  pageDescription,
}: {
  intent: IntentDetail;
  pageDescription?: string;
}) {
  const t = useT();
  const { lang } = useShell();
  const dash = t('u1.dash');
  const rows = useMemo(() => [intent], [intent]);
  const progress = useIntentProgress(rows);
  const paged = pageDescription !== undefined;
  // U40 (BR401.1, BR401.2): status · plan · current stage · start on one 4-column row, and the
  // phase strip under it (the earlier fifth "단계 진행" cell). Values and wordings are as before.
  const container = (
    <div data-testid="intent-detail-header-card">
      <Container {...(paged ? {} : { header: <Header variant="h1">{intent.label}</Header> })}>
        <SpaceBetween size="s">
          <KeyValuePairs
            columns={4}
            items={[
              { label: t('u1.detail.status'), value: <StatusLabel status={intent.status} /> },
              { label: t('u1.detail.scope'), value: intent.scope || dash },
              {
                label: t('u1.detail.stage'),
                value: <ProgressCell row={intent} progress={progress.get(intent.intentKey)} />,
              },
              {
                label: t('u1.detail.started'),
                value: formatDateTime(intent.startedAt, dash, lang),
              },
            ]}
          />
          <PhaseStrip phaseProgress={intent.phaseProgress} />
        </SpaceBetween>
      </Container>
    </div>
  );
  return (
    <div data-testid="intent-detail-header">
      {paged ? (
        <SpaceBetween size="l">
          <PageHeader title={intent.label} description={pageDescription} />
          {container}
        </SpaceBetween>
      ) : (
        container
      )}
    </div>
  );
}
