// U11 horizontal Gantt of the intent detail's timeline tab (BR85.1-BR85.4, US3.1, US3.2). U40
// (performance-design.md section 1, security-design.md NFR3.407-NFR3.408): only this header is
// in the entry - the container, the h2 title, the selection note, [거르기 풀기] and the view
// toggle - and the body (model, empty state, chart, legend, stage table) loads into the lazy
// `gantt` chunk through one fixed import(). While the chunk loads the place says so; when the
// chunk or the drawing fails, only the body place shows the U4 failure text with [다시 시도].
// The header stays, so the title order and the aria-labelledby target are always there. The
// header counts the loads it starts; a body drawn after a retry (count 2 or more) moves the
// focus to the title, a first draw never takes the focus. The console gets the place's name and
// the error name only (NFR2.404).
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback, useRef, useState } from 'react';
import { LazyPlace } from '../../app-shell/LazyPlace.tsx';
import { useT } from '../../app-shell/messages.ts';
import type { SlotProps } from '../../app-shell/registry.ts';
import { TableViewToggle } from '../../app-shell/visual/index.ts';
import { useDetail } from '../detail-context.tsx';
import type { GanttBodyProps } from './GanttBody.tsx';

const loadBody = () => import('./GanttBody.tsx').then((m) => ({ default: m.GanttBody }));

/** The slot props (unused: the gantt reads the detail context) and the test seam. */
export interface GanttTimelineProps extends Partial<SlotProps> {
  /** The chunk loader (tests give a failing one); default the real import(). */
  readonly load?: typeof loadBody;
}

export function GanttTimeline({ load = loadBody }: GanttTimelineProps) {
  const t = useT();
  const detail = useDetail();
  const [table, setTable] = useState(false);
  const loads = useRef(0);
  const title = useRef<HTMLSpanElement>(null);
  const counted = useCallback(() => {
    loads.current += 1;
    return load();
  }, [load]);
  const onDrawn = useCallback(() => {
    if (loads.current >= 2) title.current?.focus();
  }, []);
  if (!detail) return null;
  const { selection } = detail;
  const props: GanttBodyProps = { table, onDrawn };
  return (
    <div data-testid="u4-timeline">
      <Container
        header={
          <Header
            variant="h2"
            description={
              selection.stage !== null
                ? t('u4.selection.note', {
                    stage: selection.unit
                      ? `${selection.stage} (${selection.unit})`
                      : selection.stage,
                  })
                : undefined
            }
            actions={
              <SpaceBetween direction="horizontal" size="xs">
                {selection.stage !== null && (
                  <Button onClick={() => detail.select(null, null)} data-testid="u4-timeline-clear">
                    {t('u4.timeline.clear')}
                  </Button>
                )}
                {/* U40 (BR403.4, SG-36): the shared chart / table switch over the body place. */}
                <TableViewToggle
                  showTable={table}
                  onToggle={() => setTable((v) => !v)}
                  controls="u4-gantt-body"
                />
              </SpaceBetween>
            }
          >
            <span id="u4-gantt-title" ref={title} tabIndex={-1}>
              {t('u4.timeline.title')}
            </span>
          </Header>
        }
      >
        <div id="u4-gantt-body">
          <LazyPlace
            load={counted}
            texts={{ loading: t('u4.loading'), failed: t('u4.slotFailed'), retry: t('u4.retry') }}
            testIds={{ loading: 'u4-gantt-loading', failed: 'u4-gantt-failed' }}
            errorLog="u4-gantt-failed"
            props={props}
          />
        </div>
      </Container>
    </div>
  );
}
