// U7 demo guide panel (BR56.1-BR56.4, NFR7.16, NFR10.9, NFR2.38): the split panel content -
// act name and position ('1막 추적 · 3/3'), scene title, speaker notes, [이전] [다음]/[끝내기]
// [닫기], the "no data in this mode" info alert, the highlight-missing line and the screen
// reader announcement. All texts are message constants; nothing from the data is drawn.
// The panel does not trap the focus. Esc pressed inside it closes it, unless an inner control
// already handled the key or the key came from an open dropdown (aria-expanded="true").
import Alert from '@cloudscape-design/components/alert';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import LiveRegion from '@cloudscape-design/components/live-region';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { useT } from '../app-shell/messages.ts';
import { PANEL_TEST_ID, useGuide } from './guide-state.tsx';
import { SCENE_COUNT, SCENES, actNumber, positionInAct, sceneHref } from './scenes.ts';
import './u7.css';

function isInsideOpenDropdown(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('[aria-expanded="true"]') !== null;
}

export function GuidePanel() {
  const t = useT();
  const {
    sceneIndex,
    featured,
    highlight,
    announcement,
    prev,
    next,
    close,
    finish,
    setTitle,
    focusTitleIfRequested,
    restorePanelFocus,
  } = useGuide();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scene = SCENES[sceneIndex] ?? SCENES[0]!;
  const place = positionInAct(sceneIndex);
  const targets = featured?.targets ?? null;
  const loading = featured === null && scene.needs !== 'none';
  // BR56.3: a scene without its target, or any scene when this mode has no intent at all.
  const noData =
    targets !== null &&
    (scene.needs !== 'none' ? sceneHref(scene, targets) === null : targets.basis === 'none');
  const last = sceneIndex === SCENE_COUNT - 1;

  // The title gets the focus when the panel has just opened and mounted after the open.
  // A panel re-mounted by a scene's route change gives the focus back to the moved-from control.
  useEffect(() => {
    focusTitleIfRequested();
    restorePanelFocus(rootRef.current);
  }, [focusTitleIfRequested, restorePanelFocus]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (isInsideOpenDropdown(event.target)) return;
    event.preventDefault();
    close();
  };

  return (
    <div className="u7-panel" data-testid={PANEL_TEST_ID} ref={rootRef} onKeyDown={onKeyDown}>
      <SpaceBetween size="m">
        <Box variant="small" color="text-body-secondary" data-testid="u7-guide-position">
          {t('u7.panel.position', {
            act: actNumber(place.act),
            actName: t(`u7.act.${place.act}`),
            position: place.position,
            total: place.total,
          })}
        </Box>
        <h3 className="u7-panel__title" tabIndex={-1} ref={setTitle} data-testid="u7-guide-title">
          {t(scene.titleKey)}
        </h3>
        <div>
          <Box variant="awsui-key-label">{t('u7.panel.notes')}</Box>
          <Box variant="p" data-testid="u7-guide-notes">
            {t(scene.notesKey)}
          </Box>
        </div>
        {featured?.errorKey && (
          <Alert type="error" data-testid="u7-guide-error">
            {t(featured.errorKey)}
          </Alert>
        )}
        {loading && <Box data-testid="u7-guide-loading">{t('u7.panel.loading')}</Box>}
        {noData && (
          <Alert type="info" data-testid="u7-guide-no-data">
            {t('u7.panel.noData')}
          </Alert>
        )}
        {highlight === 'missing' && (
          <Box data-testid="u7-guide-highlight-missing">{t('u7.panel.highlightMissing')}</Box>
        )}
        <div data-testid="u7-guide-live">
          <LiveRegion hidden>{announcement}</LiveRegion>
        </div>
        <SpaceBetween direction="horizontal" size="xs">
          <Button onClick={prev} disabled={sceneIndex === 0} data-testid="u7-guide-prev">
            {t('u7.panel.prev')}
          </Button>
          {last ? (
            // U19 (BR121.5): [끝내기] ends the TOUR; ✕ / Esc / [닫기] close the panel only.
            <Button variant="primary" onClick={finish} data-testid="u7-guide-finish">
              {t('u7.panel.finish')}
            </Button>
          ) : (
            <Button variant="primary" onClick={next} data-testid="u7-guide-next">
              {t('u7.panel.next')}
            </Button>
          )}
          <Button onClick={close} data-testid="u7-guide-close">
            {t('u7.panel.close')}
          </Button>
        </SpaceBetween>
      </SpaceBetween>
    </div>
  );
}
