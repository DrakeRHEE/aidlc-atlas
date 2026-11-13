// U32 anomaly list (BR326.1; performance-design.md section 4): the first five lines, then
// "모두 보기(n)" - a Cloudscape inline-link button with aria-expanded that turns into "접기"
// and keeps the focus. When the server cut the answer (items fewer than total) the opened
// list ends with one line saying how many of how many are shown.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useState } from 'react';
import type { Anomaly } from '../../shared/contracts/index.ts';
import { AnomalyRow } from './AnomalyRow.tsx';
import { usePartT } from './part-messages.ts';

export const FOLDED_ROWS = 5;

export function AnomalyList(props: {
  readonly items: readonly Anomaly[];
  readonly total: number;
  readonly limit?: number;
}) {
  const t = usePartT();
  const limit = props.limit ?? FOLDED_ROWS;
  const [open, setOpen] = useState(false);
  const shown = open ? props.items : props.items.slice(0, limit);
  const more = props.items.length > limit;
  const truncated = props.items.length < props.total;
  return (
    <div data-testid="anomaly-list">
      <SpaceBetween size="xs">
        {shown.map((a) => (
          <AnomalyRow key={a.anomalyId} anomaly={a} />
        ))}
        {open && truncated && (
          <Box color="text-body-secondary" data-testid="anomaly-truncated">
            {t('u11.anomalies.truncated', { total: props.total, shown: props.items.length })}
          </Box>
        )}
        {more && (
          <Button
            variant="inline-link"
            ariaExpanded={open}
            onClick={() => setOpen((value) => !value)}
            data-testid="anomaly-more"
          >
            {open
              ? t('u11.anomalies.more.hide')
              : t('u11.anomalies.more.show', { count: props.total })}
          </Button>
        )}
      </SpaceBetween>
    </div>
  );
}
