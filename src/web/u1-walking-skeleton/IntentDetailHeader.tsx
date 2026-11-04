// Intent detail header (W4 step 5): name, plan, status, current stage, start time and the
// per-phase progress. Later units add their own sections below (C13 slots).
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import SpaceBetween from '@cloudscape-design/components/space-between';
import type { IntentDetail } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { formatDateTime } from './format.ts';
import { StatusLabel } from './StatusLabel.tsx';

export function IntentDetailHeader({ intent }: { intent: IntentDetail }) {
  const t = useT();
  const dash = t('u1.dash');
  const phases = Object.entries(intent.phaseProgress);
  return (
    <div data-testid="intent-detail-header">
      <Container header={<Header variant="h1">{intent.label}</Header>}>
        <KeyValuePairs
          columns={3}
          items={[
            { label: t('u1.detail.scope'), value: intent.scope || dash },
            { label: t('u1.detail.status'), value: <StatusLabel status={intent.status} /> },
            { label: t('u1.detail.stage'), value: intent.currentStage ?? dash },
            { label: t('u1.detail.started'), value: formatDateTime(intent.startedAt, dash) },
            {
              label: t('u1.detail.phases'),
              value:
                phases.length === 0 ? (
                  dash
                ) : (
                  <SpaceBetween size="xxs">
                    {phases.map(([phase, status]) => (
                      <Box key={phase}>
                        {phase}: {t(`u1.phase.${status}`)}
                      </Box>
                    ))}
                  </SpaceBetween>
                ),
            },
          ]}
        />
      </Container>
    </div>
  );
}
