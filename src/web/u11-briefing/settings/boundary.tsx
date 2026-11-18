// U35 the one door of web-u2 into u11-briefing (BR357.3, ADR-007; logical-components.md LC-12;
// performance-design.md section 5; ESLint: web-u2 may import this file only). The settings screen
// places BriefingSettingsPlace after the organization baseline; the part, its requests and its
// wordings load with a fixed import() into the lazy `briefing-settings` chunk the first time the
// place is drawn (the U31 read-settings way). The place is a U30 LazyPlace - its own error
// boundary, so a failed chunk shows one line with [다시 시도] and the rest of the screen stays.
// The three place texts are the settings screen's existing lazy wordings (no new entry text).
// U36 (performance-design.md PD-3, PD-4 with the 2026-11-17 change line, logical-components.md
// LC-22): the briefing controls and the consent modal are one lazy `briefing-controls` chunk; its
// import() stays in this entry file (check-bundle reaches a lazy chunk only through an entry
// module's import()) and goes to the part as a property.
import { createElement } from 'react';
import { LazyPlace } from '../../app-shell/LazyPlace.tsx';
import { useT } from '../../app-shell/messages.ts';

const loadSettingsPart = () =>
  import('./BriefingSettingsPart.tsx').then((m) => ({ default: m.BriefingSettingsPart }));

type ControlsModule = typeof import('./BriefingControls.tsx');

/** The lazy load (an object, so tests can replace `load` with a failing one; the U43 way). */
export const controlsLoader = {
  load: (): Promise<ControlsModule> => import('./BriefingControls.tsx'),
};

let controls: Promise<ControlsModule> | null = null;

/**
 * U36 (LC-22): the controls and consent modal module, loaded once by the real-mode part.
 * U42 (PD-3, LC-10a): one module-level promise remembers the load, and a failure forgets it, so
 * the part's [다시 시도] loads again.
 */
export const loadBriefingControls = (): Promise<ControlsModule> =>
  (controls ??= controlsLoader.load().catch((error: unknown) => {
    controls = null;
    throw error;
  }));

/** What the lazy settings part receives from this door. */
export interface BriefingSettingsPartProps {
  readonly loadControls: typeof loadBriefingControls;
}

/** The briefing part of the settings screen (real mode: the form; sample mode: one line). */
export function BriefingSettingsPlace() {
  const t = useT();
  return createElement(LazyPlace<BriefingSettingsPartProps>, {
    load: loadSettingsPart,
    texts: {
      loading: t('u2.lazy.loading'),
      failed: t('u2.lazy.failed'),
      retry: t('u2.lazy.retry'),
    },
    testIds: {
      loading: 'briefing-settings-place-loading',
      failed: 'briefing-settings-place-failed',
    },
    errorLog: 'u35-briefing-settings-failed',
    props: { loadControls: loadBriefingControls },
  });
}
