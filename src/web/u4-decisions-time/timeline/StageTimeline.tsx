// Stage timeline (BR30.1, US3.1): one row per stage of the state file with its status (text +
// icon, never colour alone), elapsed and wait. A Construction row opens its unit rows. Choosing
// a row filters the graph, the feed and the outputs to that stage (unit); choosing it again
// clears the filter (?stage=&unit=).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator, {
  type StatusIndicatorProps,
} from '@cloudscape-design/components/status-indicator';
import ToggleButton from '@cloudscape-design/components/toggle-button';
import { useMemo } from 'react';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT, type Translate } from '../../app-shell/messages.ts';
import { useDetail } from '../detail-context.tsx';
import { elapsedText } from '../format.ts';
import { buildTimelineRows, type RowStatus, type TimelineRow } from './rows.ts';

const INDICATOR: Readonly<Record<RowStatus, StatusIndicatorProps.Type>> = {
  complete: 'success',
  'in-progress': 'in-progress',
  awaiting: 'pending',
  revising: 'warning',
  skipped: 'stopped',
  planned: 'not-started',
  unknown: 'info',
};

export function StatusText({ status, mark }: { status: RowStatus; mark: string | null }) {
  const t = useT();
  return (
    <StatusIndicator type={INDICATOR[status]}>
      {status === 'unknown'
        ? t('u4.status.unknown', { mark: mark ?? '' })
        : t(`u4.status.${status}`)}
    </StatusIndicator>
  );
}

function timeText(t: Translate, row: TimelineRow, hasAudit: boolean): string {
  if (!hasAudit) return t('u4.hours.none');
  if (!row.totals) return t('u4.dash');
  return elapsedText(t, row.totals.elapsedHours, row.totals.waitHours);
}

/**
 * U11 (BR85.2): `embedded` draws the table inside the Gantt's [표로 보기] - an h3 title, no
 * clear button of its own (the Gantt header has it) and the root test id u4-timeline-table
 * (u4-timeline is the Gantt's root now). The rows are unchanged.
 */
export function StageTimeline({ embedded = false }: { embedded?: boolean }) {
  const t = useT();
  const detail = useDetail();
  const rows = useMemo(
    () => (detail ? buildTimelineRows(detail.checklist, detail.runs, detail.now) : []),
    [detail],
  );
  if (!detail) return null;
  const { selection } = detail;
  const toggle = (stage: string, unit: string | null) => {
    const same = selection.stage === stage && selection.unit === unit;
    detail.select(same ? null : stage, same ? null : unit);
  };
  return (
    <div data-testid={embedded ? 'u4-timeline-table' : 'u4-timeline'}>
      <Container
        header={
          <Header
            variant={embedded ? 'h3' : 'h2'}
            actions={
              !embedded &&
              selection.stage !== null && (
                <Button onClick={() => detail.select(null, null)} data-testid="u4-timeline-clear">
                  {t('u4.timeline.clear')}
                </Button>
              )
            }
            description={
              !embedded && selection.stage !== null
                ? t('u4.timeline.filtered', {
                    stage: selection.unit
                      ? `${selection.stage} (${selection.unit})`
                      : selection.stage,
                  })
                : undefined
            }
          >
            {embedded ? t('u4.gantt.table') : t('u4.timeline.title')}
          </Header>
        }
      >
        {rows.length === 0 ? (
          // U46 (BR461.1): the empty-state kit, today's sentence as its title.
          <LazyEmptyState
            place="intent.timeline"
            fallback={t('u4.timeline.empty')}
            testId="u4-timeline-empty"
          />
        ) : (
          <SpaceBetween size="xxs">
            {rows.map((row, i) => {
              const heading = row.phase !== null && (i === 0 || rows[i - 1]?.phase !== row.phase);
              const selected = selection.stage === row.stage && selection.unit === null;
              return (
                <div
                  key={row.stage}
                  data-testid="u4-timeline-row"
                  data-stage={row.stage}
                  data-status={row.status}
                >
                  {/* U10 (BR83.4, axe heading-order): h3 under the h2 container title,
                      drawn at the h4 size it had. */}
                  {heading && (
                    <Box
                      variant={embedded ? 'h4' : 'h3'}
                      fontSize="heading-s"
                      padding={{ top: 's' }}
                    >
                      {row.phase}
                    </Box>
                  )}
                  <SpaceBetween direction="horizontal" size="m" alignItems="center">
                    <ToggleButton
                      pressed={selected}
                      onChange={() => toggle(row.stage, null)}
                      data-testid="u4-timeline-stage"
                    >
                      {row.stage}
                    </ToggleButton>
                    <StatusText status={row.status} mark={row.mark} />
                    <Box variant="small" data-testid="u4-timeline-time">
                      {timeText(t, row, detail.hasAudit)}
                    </Box>
                  </SpaceBetween>
                  {row.units.length > 0 && (
                    <ExpandableSection
                      headerText={t('u4.timeline.units', { count: row.units.length })}
                      data-testid="u4-timeline-units"
                    >
                      <SpaceBetween size="xxs">
                        {row.units.map((u) => (
                          <SpaceBetween
                            key={u.unit}
                            direction="horizontal"
                            size="m"
                            alignItems="center"
                          >
                            <ToggleButton
                              pressed={selection.stage === row.stage && selection.unit === u.unit}
                              onChange={() => toggle(row.stage, u.unit)}
                              data-testid="u4-timeline-unit"
                            >
                              {u.unit}
                            </ToggleButton>
                            <StatusText status={u.status} mark={null} />
                            <Box variant="small">{elapsedText(t, u.elapsedHours, u.waitHours)}</Box>
                          </SpaceBetween>
                        ))}
                      </SpaceBetween>
                    </ExpandableSection>
                  )}
                </div>
              );
            })}
          </SpaceBetween>
        )}
      </Container>
    </div>
  );
}
