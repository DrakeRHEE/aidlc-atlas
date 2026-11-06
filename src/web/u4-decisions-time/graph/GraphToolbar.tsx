// U11 graph buttons (BR86.2, BR86.5, interaction-spec DecisionGraphZoom): [축소] [확대]
// [왼쪽으로] [오른쪽으로] [확대 해제], each its own Tab stop, named by text (the symbol only
// helps), switched off when it would do nothing (controlsOf). The graph's keyboard shortcuts
// (- + [ ] 0) call the same actions.
import Button from '@cloudscape-design/components/button';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useT } from '../../app-shell/messages.ts';
import type { ViewportControls } from './viewport.ts';

export interface GraphToolbarProps {
  readonly controls: ViewportControls;
  onZoomOut(): void;
  onZoomIn(): void;
  onLeft(): void;
  onRight(): void;
  onReset(): void;
}

export function GraphToolbar(props: GraphToolbarProps) {
  const t = useT();
  const { controls } = props;
  return (
    <div role="group" aria-label={t('u4.graph.toolbar')} data-testid="u4-graph-toolbar">
      <SpaceBetween direction="horizontal" size="xs">
        <Button
          iconName="zoom-out"
          disabled={!controls.canZoomOut}
          onClick={props.onZoomOut}
          data-testid="u4-graph-zoom-out"
        >
          {t('u4.graph.zoomOut')}
        </Button>
        <Button
          iconName="zoom-in"
          disabled={!controls.canZoomIn}
          onClick={props.onZoomIn}
          data-testid="u4-graph-zoom-in"
        >
          {t('u4.graph.zoomIn')}
        </Button>
        <Button
          iconName="angle-left"
          disabled={!controls.canLeft}
          onClick={props.onLeft}
          data-testid="u4-graph-left"
        >
          {t('u4.graph.left')}
        </Button>
        <Button
          iconName="angle-right"
          disabled={!controls.canRight}
          onClick={props.onRight}
          data-testid="u4-graph-right"
        >
          {t('u4.graph.right')}
        </Button>
        <Button
          iconName="zoom-to-fit"
          disabled={!controls.canReset}
          onClick={props.onReset}
          data-testid="u4-graph-reset"
        >
          {t('u4.graph.reset')}
        </Button>
      </SpaceBetween>
    </div>
  );
}
