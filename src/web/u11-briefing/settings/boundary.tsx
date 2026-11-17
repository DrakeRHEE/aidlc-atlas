// U35 the one door of web-u2 into u11-briefing (BR357.3, ADR-007; logical-components.md LC-12;
// performance-design.md section 5; ESLint: web-u2 may import this file only). The settings screen
// places BriefingSettingsPlace after the organization baseline; the part, its requests and its
// wordings load with a fixed import() into the lazy `briefing-settings` chunk the first time the
// place is drawn (the U31 read-settings way). The place is a U30 LazyPlace - its own error
// boundary, so a failed chunk shows one line with [다시 시도] and the rest of the screen stays.
// The three place texts are the settings screen's existing lazy wordings (no new entry text).
import { createElement } from 'react';
import { LazyPlace } from '../../app-shell/LazyPlace.tsx';
import { useT } from '../../app-shell/messages.ts';

const loadSettingsPart = () =>
  import('./BriefingSettingsPart.tsx').then((m) => ({ default: m.BriefingSettingsPart }));

/** The briefing part of the settings screen (real mode: the form; sample mode: one line). */
export function BriefingSettingsPlace() {
  const t = useT();
  return createElement(LazyPlace<object>, {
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
    props: {},
  });
}
