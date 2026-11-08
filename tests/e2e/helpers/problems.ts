// U21 (BR133.1, NFR6.215): the console watcher, lifted whole out of
// tests/e2e/u14-polish-fixes/polish.spec.ts (where it was file-private) so the U21 specs extend
// the SAME mechanism to the screens this intent changed. It counts console errors, page errors
// and 4xx/5xx answers - warnings are NOT counted (Q3 A). Because `response >= 400` is counted,
// start watching right before moving to the screen under test and read the problems once that
// screen is visible, so a test that provokes a 4xx on purpose never shares a watcher.
import type { Page } from '@playwright/test';

/** Console errors, page errors and 4xx/5xx responses seen by the page from now on. */
export function watchProblems(page: Page): () => string[] {
  const seen: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') seen.push(`console: ${msg.text()} @ ${msg.location().url}`);
  });
  page.on('pageerror', (err) => seen.push(`pageerror: ${err.message}`));
  page.on('response', (res) => {
    if (res.status() >= 400) seen.push(`response ${res.status()}: ${res.url()}`);
  });
  return () => [...seen];
}

/** Console warnings seen from now on - recorded for the code summary, never a pass/fail bar. */
export function watchWarnings(page: Page): () => string[] {
  const seen: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'warning') seen.push(`warning: ${msg.text()} @ ${msg.location().url}`);
  });
  return () => [...seen];
}
