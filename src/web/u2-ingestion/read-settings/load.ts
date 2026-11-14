// U31 the one door into the lazy `read-settings` chunk (NFR8.311, ESLint B3): the two places load
// their parts with import() only, so the parts, their wordings and the Cloudscape progress bar
// stay out of the entry bundle. While a part loads, its place says so; a failed load shows one
// line with [다시 시도] (the U30 LazyPlace), and the rest of the screen stays as it is.
import { createElement } from 'react';
import { LazyPlace } from '../../app-shell/LazyPlace.tsx';
import { useT } from '../../app-shell/messages.ts';
import type { ReadingRowsProps } from './ReadingRows.tsx';
import type { ReadSettingsProps } from './ReadSettings.tsx';

const loadReadSettings = () => import('./ReadSettings.tsx');
const loadReadingRows = () => import('./ReadingRows.tsx');

function usePlaceTexts() {
  const t = useT();
  return {
    loading: t('u2.lazy.loading'),
    failed: t('u2.lazy.failed'),
    retry: t('u2.lazy.retry'),
  };
}

/** The large files and the read cache button of the settings screen (real mode). */
export function ReadSettingsPlace(props: ReadSettingsProps) {
  return createElement(LazyPlace<ReadSettingsProps>, {
    load: loadReadSettings,
    texts: usePlaceTexts(),
    testIds: { loading: 'read-settings-loading', failed: 'read-settings-failed' },
    errorLog: 'u31-read-settings-failed',
    props,
  });
}

/** The progress rows of the reading notice. */
export function ReadingRowsPlace(props: ReadingRowsProps) {
  return createElement(LazyPlace<ReadingRowsProps>, {
    load: loadReadingRows,
    texts: usePlaceTexts(),
    testIds: { loading: 'u2-reading-loading', failed: 'u2-reading-failed' },
    errorLog: 'u31-reading-rows-failed',
    props,
  });
}
