// U9 screen-test helpers (unit-test-instructions.md: the u9 api module - fetchTrace,
// fetchTraceNodes, fetchTraceList - is swapped for test answers; Cloudscape renders for real).
// Answers are built from the C15-C17 types. The shell's /status comes from the U3 fake with a
// snapshot id the test can move, so the shell's dataVersion changes like after a re-read.
import { I18nProvider } from '@cloudscape-design/components/i18n';
import enMessages from '@cloudscape-design/components/i18n/messages/all.en';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { act, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { expect } from 'vitest';
import type {
  Envelope,
  FrGauge,
  Meta,
  NfrGauge,
  TraceListRow,
  TraceNodesData,
  TraceNodeView,
  TraceView,
} from '../../../src/shared/contracts/index.ts';
import { ApiClientError } from '../../../src/web/api/client.ts';
import { buildCatalog, CatalogContext } from '../../../src/web/app-shell/messages.ts';
import { loadRegistrations, type Lang } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider, useShell } from '../../../src/web/app-shell/shell-context.tsx';
import { fakeHandlers, makeFake } from '../../u3-hierarchy-people/web/helpers.ts';

export const META: Meta = {
  dataMode: 'demo',
  snapshotId: 'snap-u9',
  readAt: '2026-11-06T00:00:00.000Z',
  partial: false,
  failedSources: [],
};

export const fr = (
  numerator: number,
  denominator: number,
  extra: Partial<FrGauge> = {},
): FrGauge => ({
  numerator,
  denominator,
  notApplicable: 0,
  cannotJudge: 0,
  inProgress: 0,
  broken: 0,
  ...extra,
});

export const nfr = (
  numerator: number,
  denominator: number,
  extra: Partial<NfrGauge> = {},
): NfrGauge => ({
  numerator,
  denominator,
  notMet: 0,
  unverified: 0,
  notApplicable: 0,
  unknown: 0,
  ...extra,
});

export function node(path: string, extra: Partial<TraceNodeView> = {}): TraceNodeView {
  const last = path.split('/').at(-1) ?? path;
  const [kind = 'fr', rest = last] = last.split(':');
  const id = decodeURIComponent(rest.split('@')[0] ?? rest);
  return {
    nodePath: path,
    kind: kind as TraceNodeView['kind'],
    upstreamId: id,
    label: id,
    truncated: false,
    status: 'linked',
    statusDetail: null,
    unitName: null,
    fileKind: null,
    childCount: 0,
    rollup: null,
    nextOffset: null,
    ...extra,
  };
}

/** n children of `parent` (sub FR rows FR1.1 ...). */
export function kidsOf(parent: string, n: number, from = 0): TraceNodeView[] {
  return Array.from({ length: n }, (_, i) => node(`${parent}/sub-fr:FR1.${from + i + 1}`));
}

export function view(extra: Partial<TraceView> = {}): TraceView {
  return {
    intentKey: 'github.com/demo-x/shop/default/261101-sample',
    hasTrace: true,
    gauges: {
      topFr: fr(2, 3, { broken: 1 }),
      subFr: fr(4, 7, { notApplicable: 1, broken: 1 }),
      nfr: nfr(3, 6, { notMet: 1, unverified: 1, notApplicable: 1 }),
    },
    brokenCount: 2,
    readIssueCount: 0,
    readIssues: [],
    readIssuesTruncated: false,
    unknownValueCount: 0,
    roots: [
      node('fr:FR1', {
        childCount: 2,
        status: 'partial',
        rollup: { numerator: 1, denominator: 2 },
        children: [
          node('fr:FR1/sub-fr:FR1.1', { childCount: 1 }),
          node('fr:FR1/sub-fr:FR1.2', { status: 'broken' }),
        ],
      }),
      node('nfr:NFR1', { childCount: 0, rollup: { numerator: 1, denominator: 1 }, children: [] }),
    ],
    ...extra,
  };
}

export const env = <T,>(data: T, meta: Meta = META): Envelope<T> => ({ data, meta });
export const pageOf = (
  path: string,
  children: TraceNodeView[],
  total = children.length,
  nextOffset: number | null = null,
): TraceNodesData => ({
  nodePath: path,
  children,
  total,
  nextOffset,
});

export function listRow(extra: Partial<TraceListRow> = {}): TraceListRow {
  return {
    intentKey: 'github.com/demo-x/shop/default/261101-a',
    label: 'a',
    orgName: 'demo-x',
    projectName: 'shop',
    spaceName: 'default',
    hasTrace: true,
    completed: false,
    topFr: fr(1, 2),
    subFr: fr(3, 4),
    nfrMet: nfr(5, 10),
    brokenCount: 0,
    ...extra,
  };
}

export const notFound = () => new ApiClientError('NOT_FOUND', 404, 'req-404');
export const failure = () => new ApiClientError('INTERNAL', 500, 'req-500');

/** The shell's api answers: the U3 fake, with a /status snapshot id the test controls. */
export function shellHandlers(state: { snapshotId: string }) {
  const base = fakeHandlers(makeFake());
  const apiGet = async (path: string): Promise<Envelope<unknown>> => {
    const answer = await base.apiGet(path);
    if (path === '/status')
      return { ...answer, meta: { ...answer.meta, snapshotId: state.snapshotId } };
    return answer;
  };
  return { apiGet, apiSend: base.apiSend };
}

function RefreshStatus() {
  const { refreshStatus, dataVersion } = useShell();
  return (
    <button
      type="button"
      data-testid="refresh-status"
      data-version={dataVersion}
      onClick={refreshStatus}
    >
      refresh
    </button>
  );
}

/** Renders `ui` inside the shell provider with the language's catalog. */
export function renderInShell(ui: ReactElement, lang: Lang = 'ko') {
  const registrations = loadRegistrations();
  return render(
    <I18nProvider locale={lang} messages={[koMessages, enMessages]}>
      <CatalogContext.Provider value={buildCatalog(registrations, lang)}>
        <ShellProvider registrations={registrations} lang={lang} onLangChange={() => undefined}>
          {ui}
          <RefreshStatus />
        </ShellProvider>
      </CatalogContext.Provider>
    </I18nProvider>,
  );
}

/** Moves the /status snapshot id and asks it again (dataVersion goes up). */
export async function newSnapshot(state: { snapshotId: string }, id: string): Promise<void> {
  state.snapshotId = id;
  const button = screen.getByTestId('refresh-status');
  const before = button.dataset.version;
  await act(async () => button.click());
  await waitFor(() => expect(button.dataset.version).not.toBe(before));
}

export const MARKUP = '<img src=x onerror=alert(1)>';
