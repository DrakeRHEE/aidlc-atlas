// U11 end to end (NFR1.12, BR86.7 (b), performance-design.md sections 2 and 6): the redraw of
// the decision graph for 2,000 points. The large test intent (fixed seed, 8 made-up people, 15
// stages) is written to a temporary workspace at run time, registered as a source and read in
// real mode, with a people mapping (PUT, the earlier table put back in afterAll) linking its
// clones to the 8 people. Measured inside the page: from the [확대] click (capture listener) to
// the first change of the "표시:" range text (MutationObserver), one warm-up then the median of
// five, each from the whole range ([확대 해제] between). Local 100 ms, CI 200 ms. afterAll
// removes the source, the mapping and the folder and returns to sample mode even on failure.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type APIRequestContext } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { buildWorkspace } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import {
  BIG_DIR,
  BIG_PEOPLE,
  BIG_POINTS,
  bigIntent,
} from '../../u11-intent-detail/fixtures/big-intent.ts';

const LIMIT_MS = process.env.CI ? 200 : 100;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const PROJECT = 'github.com/demo-e2e/u11-big';
const BIG_KEY = `${PROJECT}/default/${BIG_DIR}`;

interface MappingTable {
  readonly people: readonly unknown[];
  readonly cloneLinks: readonly unknown[];
  readonly botOverrides: readonly unknown[];
  readonly updatedAt: string | null;
}

let tmp: string;
let original: MappingTable | null = null;

async function settings(request: APIRequestContext, dataMode: 'demo' | 'real'): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode, language: 'ko', theme: 'light', autoIntervalMinutes: 5 },
  });
  await expect
    .poll(
      async () =>
        ((await (await request.get('/api/v1/status')).json()) as { meta: { dataMode: string } })
          .meta.dataMode,
      { timeout: 15_000 },
    )
    .toBe(dataMode);
}

const mapping = async (request: APIRequestContext): Promise<MappingTable> =>
  ((await (await request.get('/api/v1/people/mapping')).json()) as { data: MappingTable }).data;

async function putMapping(request: APIRequestContext, table: Omit<MappingTable, 'updatedAt'>) {
  const current = await mapping(request);
  const answer = await request.put('/api/v1/people/mapping', {
    headers,
    data: { mapping: table, baseUpdatedAt: current.updatedAt },
  });
  expect(answer.status()).toBeLessThan(300);
}

test.beforeAll(async ({ request }) => {
  tmp = mkdtempSync(join(tmpdir(), 'atlas-e2e-u11-big-'));
  const big = bigIntent(BIG_KEY);
  const root = buildWorkspace(
    tmp,
    'big',
    [{ slug: 'big-decisions', dirName: BIG_DIR, audit: big.audit }],
    {
      marker: JSON.stringify({ schemaVersion: 1, remote: `https://${PROJECT}` }),
    },
  );
  const added = await request.post('/api/v1/sources', {
    headers,
    data: { kind: 'local', location: root },
  });
  expect(added.status()).toBeLessThan(300);
  await settings(request, 'real');
  original = await mapping(request);
  await putMapping(request, big.mapping);
});

test.afterAll(async ({ request }) => {
  try {
    if (original) {
      await putMapping(request, {
        people: original.people,
        cloneLinks: original.cloneLinks,
        botOverrides: original.botOverrides,
      });
    }
    await settings(request, 'demo');
    const sources = (await (await request.get('/api/v1/sources')).json()) as {
      data: Array<{ sourceId: string }>;
    };
    for (const s of sources.data)
      await request.delete(`/api/v1/sources/${s.sourceId}`, { headers });
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

const median = (values: number[]): number => [...values].sort((a, b) => a - b)[values.length >> 1]!;

test(`redraws 2,000 points after [확대] within ${LIMIT_MS} ms (NFR1.12)`, async ({
  page,
  request,
}) => {
  // Pre-checks: the answer holds 2,000 points of 8 people, and the graph is drawn.
  await expect
    .poll(
      async () => {
        const answer = await request.get(`/api/v1/intents/${encodeURIComponent(BIG_KEY)}/events`);
        if (answer.status() !== 200) return -1;
        const events = (
          (await answer.json()) as {
            data: Array<{ letter: string | null; personBasis: string | null }>;
          }
        ).data;
        return events.filter((e) => e.letter !== null && e.personBasis === 'mapping').length;
      },
      { timeout: 20_000 },
    )
    .toBe(BIG_POINTS);
  await page.goto(`/intents/${encodeURIComponent(BIG_KEY)}?tab=decisions`);
  await expect(
    page.locator('[data-testid="u4-graph-point"], [data-testid="u4-graph-cluster"]').first(),
  ).toBeVisible();
  await expect(page.getByTestId('u4-graph-lane')).toHaveCount(BIG_PEOPLE);
  await expect(page.getByTestId('u4-graph-range')).toContainText('(전체)');

  const times = await page.evaluate(async (runs) => {
    const range = document.querySelector('[data-testid="u4-graph-range"]')!;
    const button = (id: string) =>
      (document.querySelector(`[data-testid="${id}"]`)!.closest('button') ??
        document.querySelector(`[data-testid="${id}"]`)) as HTMLButtonElement;
    const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));
    const measure = () =>
      new Promise<number>((resolve) => {
        const before = range.textContent;
        let started = 0;
        const zoom = button('u4-graph-zoom-in');
        const onClick = () => {
          started = performance.now();
        };
        zoom.addEventListener('click', onClick, { capture: true, once: true });
        const observer = new MutationObserver(() => {
          if (range.textContent === before) return;
          observer.disconnect();
          resolve(performance.now() - started);
        });
        observer.observe(range, { characterData: true, childList: true, subtree: true });
        zoom.click();
      });
    const out: number[] = [];
    for (let i = 0; i < runs; i += 1) {
      out.push(await measure());
      button('u4-graph-reset').click();
      while (!(range.textContent ?? '').includes('(전체)')) await frame();
      await frame();
    }
    return out;
  }, 6);
  const timed = times.slice(1);
  console.log(`NFR1.12 zoom redraw (ms): ${timed.map((t) => t.toFixed(1)).join(', ')}`);
  expect(median(timed)).toBeLessThan(LIMIT_MS);
});
