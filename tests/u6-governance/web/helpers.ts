// Screen-test data for U6 (unit-test-instructions.md: the API client is swapped for test
// answers; Cloudscape renders for real; late answers are unresolved promises). The answers are
// typed with the C7 contract, shaped like the demo records (functional-spec.md section 6).
// Other paths fall through to the U5 (and U4, U3, U1) fakes.
import type {
  AidlcPluginCatalog,
  AidlcPluginView,
  CatalogEntry,
  CatalogMetaExtra,
  CatalogView,
  Envelope,
  HarnessVersion,
  IntentVersionEstimate,
  Meta,
  PluginCell,
  PluginReadIssueView,
  PluginStatusMeta,
  PluginStatusPage,
  PluginStatusRow,
  ReferenceDocument,
  VersionGroup,
} from '../../../src/shared/contracts/index.ts';
import { ApiClientError } from '../../../src/web/api/client.ts';
import { makeFake, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';
import { makeU5Fake, u5Handlers } from '../../u5-cost/web/helpers.ts';

export const ORDERS = 'github.com/demo-platform/orders';
export const INSIGHTS = 'github.com/demo-data/insights';
export const SANDBOX = 'path:/work/sandbox';
export const CHECKOUT = `${ORDERS}/default/261015-checkout-redesign`;

const META: Meta = {
  dataMode: 'demo',
  snapshotId: 'snap-u6-web',
  readAt: '2026-11-04T00:00:00.000Z',
  partial: false,
  failedSources: [],
};

const all = {
  claude: true,
  kiro: false,
  codex: false,
  cursor: false,
  opencode: false,
  copilot: false,
};

export function entry(name: string, extra: Partial<CatalogEntry> = {}): CatalogEntry {
  return {
    catalogId: `cat-${name
      .replace(/[^a-z]/g, '')
      .padEnd(12, 'x')
      .slice(0, 12)}`,
    name,
    tool: '지라',
    harnessAvailability: all,
    pluginIds: {},
    description: null,
    docLink: `https://docs.example.com/plugins/${name}`,
    updatedAt: '2026-10-01T00:00:00.000Z',
    ...extra,
  };
}

export const demoEntries = (): CatalogEntry[] => [
  entry('confluence-publish', { tool: '컨플루언스' }),
  entry('figma-handoff', { tool: '피그마' }),
  entry('jira-sync', {
    harnessAvailability: { ...all, kiro: true },
    pluginIds: { claude: 'jira-sync@demo-market' },
  }),
  entry('slack-digest', { tool: '슬랙' }),
];

const row = (
  projectKey: string,
  label: string,
  orgName: string,
  cells: PluginStatusRow['cells'],
  summary: PluginStatusRow['summary'],
): PluginStatusRow => ({
  projectKey,
  label,
  orgKey: projectKey.split('/').slice(0, 2).join('/'),
  orgName,
  cells,
  summary,
});

/** The demo status table (orders: n, d, e, n; insights / sandbox: no harness folder). */
export function demoRows(): PluginStatusRow[] {
  const none = [{ h: 'unknown', s: 'u', r: 'nf' }];
  return [
    row(INSIGHTS, 'insights', 'demo-data', [none, none, none, none], {
      enabled: 0,
      offered: 0,
      unknownReason: 'no-harness-folder',
    }),
    row(
      ORDERS,
      'orders',
      'demo-platform',
      [
        [{ h: 'claude', s: 'n' }],
        [{ h: 'claude', s: 'd' }],
        [{ h: 'claude', s: 'e' }],
        [{ h: 'claude', s: 'n' }],
      ],
      { enabled: 1, offered: 4, unknownReason: null },
    ),
    row(SANDBOX, 'sandbox', '미분류', [none, none, none, none], {
      enabled: 0,
      offered: 0,
      unknownReason: 'no-harness-folder',
    }),
  ];
}

/**
 * U16 (C33): the kind=aidlc answer of the fake - three AI-DLC plugin columns and the demo-shaped
 * adoption of each project (orders: prd-doc enabled with a version diff and design-handoff
 * composed but switched off; insights: nothing judgeable).
 */
export const demoAidlcEntries = (): PluginStatusPage['entries'] => [
  { catalogId: 'aidlc-000000000001', name: 'design-handoff' },
  { catalogId: 'aidlc-000000000002', name: 'prd-doc' },
  { catalogId: 'aidlc-000000000003', name: 'review-kit' },
];

export function demoAidlcRows(): PluginStatusRow[] {
  const unknown = [{ h: 'unknown', s: 'u', r: 'nf', t: '?' }];
  return [
    {
      ...row(INSIGHTS, 'insights', 'demo-data', [unknown, unknown, unknown], {
        enabled: 0,
        offered: 0,
        unknownReason: 'no-harness-folder',
      }),
      adoption: { enabled: [], disabledCount: 0, unknown: true },
    },
    {
      ...row(
        ORDERS,
        'orders',
        'demo-platform',
        [
          [{ h: 'claude', s: 'c', v: '0.1.0', a: '0.1.0', m: 'same', t: 'o' }],
          [
            {
              h: 'claude',
              s: 'e',
              v: '0.1.0',
              a: '0.2.0',
              m: 'diff',
              t: 's',
              g: ['prd-doc-generate|operation'],
            },
          ],
          [{ h: 'claude', s: 'n', t: 'x' }],
        ],
        { enabled: 1, offered: 3, unknownReason: null },
      ),
      adoption: {
        enabled: [
          { name: 'prd-doc', version: '0.1.0', versionMark: 'diff', authoredVersion: '0.2.0' },
        ],
        disabledCount: 1,
        unknown: false,
      },
    },
  ];
}

/** U16 (C32): the demo-shaped plugin catalog of the fake (one folder, three manifests). */
export function demoAidlcCatalog(): AidlcPluginCatalog {
  const view = (
    name: string,
    version: string,
    extra: Partial<AidlcPluginView> = {},
  ): AidlcPluginView => ({
    name,
    folderName: name,
    pluginDir: name,
    sourceLabel: 'demo-plugins',
    version,
    description: `(데모) ${name}`,
    authorName: 'Demo Plugin Team',
    dependencies: ['core'],
    contributionKeys: ['stages'],
    pluginType: 'stages',
    addedStages: [{ slug: `${name}-generate`, phase: 'operation' }],
    overlayTargets: [],
    truncated: false,
    ...extra,
  });
  return {
    folders: [{ sourceId: 'demo:plugins', label: 'demo-plugins', sample: true, pluginCount: 3 }],
    plugins: [
      view('design-handoff', '0.1.0', {
        contributionKeys: ['overlays'],
        pluginType: 'overlays',
        addedStages: [],
        overlayTargets: [{ phase: 'inception', target: 'refined-mockups' }],
      }),
      view('prd-doc', '0.2.0'),
      view('review-kit', '0.3.1', {
        contributionKeys: ['agents', 'sensors', 'knowledge'],
        pluginType: 'other',
        addedStages: [],
      }),
    ],
  };
}

export interface FakeU6 {
  catalog: CatalogEntry[];
  updatedAt: string | null;
  isDemoBase: boolean;
  catalogExtra: CatalogMetaExtra;
  dataMode: 'demo' | 'real';
  rows: PluginStatusRow[];
  /** U16 (C33): the kind=aidlc columns and rows, and the C32 catalog. */
  aidlcEntries: PluginStatusPage['entries'];
  aidlcRows: PluginStatusRow[];
  aidlcCatalog: AidlcPluginCatalog;
  aidlcReadIssues: PluginReadIssueView[];
  aidlcReadIssuesTruncated: boolean;
  aidlcCells: (projectKey: string, catalogId: string) => PluginCell[];
  totalRows: number | null;
  unknownByReason: PluginStatusMeta['unknownByReason'];
  cells: (projectKey: string, catalogId: string) => PluginCell[];
  groups: VersionGroup[];
  projectVersions: Record<string, HarnessVersion[]>;
  intentVersions: Record<string, IntentVersionEstimate[]>;
  documents: ReferenceDocument[];
  /** The next write fails with this error. */
  failWrite: ApiClientError | null;
  /** Hold every U6 GET answer until released (NFR1.56 tests). */
  hold: boolean;
  held: Array<() => void>;
  /** Fail every U6 GET with this error. */
  failGet: ApiClientError | null;
  readonly gets: string[];
  readonly sent: Array<{ method: string; path: string; body: unknown }>;
}

export const doc = (
  id: string,
  title: string,
  extra: Partial<ReferenceDocument> = {},
): ReferenceDocument => ({
  documentId: id,
  spaceKey: `${ORDERS}/default`,
  spaceName: 'default',
  projectKey: ORDERS,
  projectName: 'orders',
  title,
  kind: title.split('.').pop() ?? '',
  scope: 'space',
  linkedIntents: [],
  unresolvedLinks: 0,
  lastSyncedAt: '2026-10-16T02:00:00Z',
  ...extra,
});

export function makeU6Fake(): FakeU6 {
  return {
    catalog: demoEntries(),
    updatedAt: null,
    isDemoBase: true,
    catalogExtra: { droppedEntries: 0, demoBaseBroken: false },
    dataMode: 'demo',
    rows: demoRows(),
    aidlcEntries: demoAidlcEntries(),
    aidlcRows: demoAidlcRows(),
    aidlcCatalog: demoAidlcCatalog(),
    aidlcReadIssues: [],
    aidlcReadIssuesTruncated: false,
    aidlcCells: (projectKey, catalogId) => [
      {
        projectKey,
        catalogId,
        harness: 'claude',
        state: 'enabled',
        matchedBy: null,
        pluginKey: 'prd-doc',
        installedHere: null,
        reason: null,
        reasonFile: null,
        clonesDiffer: false,
        composedVersion: '0.1.0',
        authoredVersion: '0.2.0',
        versionMark: 'diff',
        pluginType: 'stages',
        catalogPluginDir: 'prd-doc',
        addedStages: [{ slug: 'prd-doc-generate', phase: 'operation' }],
        evidence: 'harness-no-key',
      },
    ],
    totalRows: null,
    unknownByReason: {
      'no-harness-folder': 8,
      'settings-unreadable': 0,
      'unknown-harness': 0,
      'harness-unsupported': 0,
    },
    cells: (projectKey, catalogId) => [
      {
        projectKey,
        catalogId,
        harness: 'unknown',
        state: 'unknown',
        matchedBy: null,
        pluginKey: null,
        installedHere: null,
        reason: 'no-harness-folder',
        reasonFile: null,
        clonesDiffer: false,
      },
    ],
    groups: [
      {
        harness: 'claude',
        frameworkVersion: '2.11.2',
        projectCount: 1,
        projectKeys: [ORDERS],
        projects: [
          { projectKey: ORDERS, label: 'orders', orgName: 'demo-platform', isOlder: false },
        ],
        isOlder: false,
        newestVersion: '2.11.2',
      },
      {
        harness: 'unknown',
        frameworkVersion: null,
        projectCount: 2,
        projectKeys: [INSIGHTS, SANDBOX],
        projects: [
          { projectKey: INSIGHTS, label: 'insights', orgName: 'demo-data', isOlder: false },
          { projectKey: SANDBOX, label: 'sandbox', orgName: '미분류', isOlder: false },
        ],
        isOlder: false,
        newestVersion: null,
      },
    ],
    projectVersions: {
      [ORDERS]: [
        {
          projectKey: ORDERS,
          harness: 'claude',
          harnessDir: '.claude',
          frameworkVersion: '2.11.2',
          stampUnreadable: false,
          clonesDiffer: false,
          isOlder: false,
          newestVersion: '2.11.2',
        },
      ],
      [INSIGHTS]: [],
    },
    intentVersions: {
      [CHECKOUT]: [
        {
          intentKey: CHECKOUT,
          harness: 'claude',
          versionAtStart: '2.11.2',
          versionAtEnd: '2.11.2',
          isEstimate: true,
          basis: 'current-only',
        },
      ],
    },
    documents: [
      doc('doc-demo-checkout-guide', '결제 화면 가이드.md', {
        scope: 'intents',
        linkedIntents: [{ intentKey: CHECKOUT, label: 'checkout-redesign' }],
      }),
      doc('doc-demo-orders-glossary', '주문 용어집.pdf', { lastSyncedAt: '2026-09-01T00:00:00Z' }),
    ],
    failWrite: null,
    hold: false,
    held: [],
    failGet: null,
    gets: [],
    sent: [],
  };
}

const notFound = () => new ApiClientError('NOT_FOUND', 404, 'req-404');

/** apiGet / apiSend over the U6 fake, falling back to the U5 / U4 / U3 / U1 fakes. */
export function u6Handlers(fake: FakeU6, u3Fake: FakeU3 = makeFake()) {
  const lower = u5Handlers(makeU5Fake(), u3Fake);
  const env = <T>(data: T, extra: object = {}): Envelope<T> =>
    ({ data, meta: { ...META, dataMode: fake.dataMode, ...extra } }) as Envelope<T>;
  const answer = (make: () => Envelope<unknown>): Promise<Envelope<unknown>> => {
    if (fake.failGet) return Promise.reject(fake.failGet);
    const run = (resolve: (v: Envelope<unknown>) => void, reject: (e: unknown) => void) => {
      try {
        resolve(make());
      } catch (err) {
        reject(err);
      }
    };
    if (!fake.hold) return new Promise(run);
    return new Promise((resolve, reject) => fake.held.push(() => run(resolve, reject)));
  };
  const catalogView = (): CatalogView => ({
    entries: fake.catalog,
    updatedAt: fake.updatedAt,
    isDemoBase: fake.isDemoBase,
  });

  const apiGet = async (path: string): Promise<Envelope<unknown>> => {
    const url = new URL(path, 'http://test');
    const parts = url.pathname.split('/').slice(1).map(decodeURIComponent);
    const q = url.searchParams;
    if (url.pathname === '/catalog') {
      fake.gets.push(path);
      return answer(() => env(catalogView(), fake.catalogExtra));
    }
    // U16 (C32): the AI-DLC plugin catalog.
    if (url.pathname === '/aidlc-plugins') {
      fake.gets.push(path);
      return answer(() =>
        env(fake.aidlcCatalog, {
          readIssues: fake.aidlcReadIssues,
          readIssuesTruncated: fake.aidlcReadIssuesTruncated,
        }),
      );
    }
    // U16 (C33): the same path with kind=aidlc answers the AI-DLC columns.
    if (url.pathname === '/plugin-status' && q.get('kind') === 'aidlc') {
      fake.gets.push(path);
      return answer(() => {
        const projectKey = q.get('projectKey');
        const orgKey = q.get('orgKey');
        const rows = fake.aidlcRows.filter(
          (r) => (!projectKey || r.projectKey === projectKey) && (!orgKey || r.orgKey === orgKey),
        );
        if (projectKey && rows.length === 0) throw notFound();
        const data: PluginStatusPage = { entries: fake.aidlcEntries, rows };
        return env(data, {
          page: {
            page: Number(q.get('page') ?? '1'),
            pageSize: 50,
            totalRows: fake.totalRows ?? rows.length,
          },
          unknownByReason: { ...fake.unknownByReason, 'record-unreadable': 0 },
          readIssues: fake.aidlcReadIssues,
          readIssuesTruncated: fake.aidlcReadIssuesTruncated,
        });
      });
    }
    if (url.pathname === '/plugin-status/cell' && q.get('kind') === 'aidlc') {
      fake.gets.push(path);
      return answer(() =>
        env(fake.aidlcCells(q.get('projectKey') ?? '', q.get('catalogId') ?? '')),
      );
    }
    if (url.pathname === '/plugin-status') {
      fake.gets.push(path);
      return answer(() => {
        const projectKey = q.get('projectKey');
        const orgKey = q.get('orgKey');
        const rows = fake.rows.filter(
          (r) => (!projectKey || r.projectKey === projectKey) && (!orgKey || r.orgKey === orgKey),
        );
        if (projectKey && rows.length === 0) throw notFound();
        const data: PluginStatusPage = {
          entries: [...fake.catalog]
            .sort((a, b) => (a.name < b.name ? -1 : 1))
            .map((e) => ({ catalogId: e.catalogId, name: e.name })),
          rows,
        };
        return env(data, {
          page: {
            page: Number(q.get('page') ?? '1'),
            pageSize: 50,
            totalRows: fake.totalRows ?? rows.length,
          },
          unknownByReason: fake.unknownByReason,
        });
      });
    }
    if (url.pathname === '/plugin-status/cell') {
      fake.gets.push(path);
      return answer(() => env(fake.cells(q.get('projectKey') ?? '', q.get('catalogId') ?? '')));
    }
    if (url.pathname === '/versions/summary') {
      fake.gets.push(path);
      return answer(() => env(fake.groups));
    }
    if (parts[0] === 'projects' && parts[2] === 'versions') {
      fake.gets.push(path);
      return answer(() => {
        const found = fake.projectVersions[parts[1] ?? ''];
        if (!found) throw notFound();
        return env(found);
      });
    }
    if (parts[0] === 'intents' && parts[2] === 'version') {
      fake.gets.push(path);
      return answer(() => {
        const found = fake.intentVersions[parts[1] ?? ''];
        if (!found) throw notFound();
        return env(found);
      });
    }
    if (url.pathname === '/documents') {
      fake.gets.push(path);
      return answer(() => {
        const spaceKey = q.get('spaceKey');
        const intentKey = q.get('intentKey');
        return env(
          fake.documents.filter(
            (d) =>
              (!spaceKey || d.spaceKey === spaceKey) &&
              (!intentKey ||
                d.scope === 'space' ||
                d.linkedIntents.some((l) => l.intentKey === intentKey)),
          ),
        );
      });
    }
    return lower.apiGet(path);
  };

  const apiSend = async (
    method: 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
  ): Promise<Envelope<unknown> | null> => {
    const url = new URL(path, 'http://test');
    if (!url.pathname.startsWith('/catalog')) return lower.apiSend(method, path, body);
    fake.sent.push({ method, path, body });
    if (fake.failWrite) {
      const err = fake.failWrite;
      fake.failWrite = null;
      throw err;
    }
    const now = new Date(
      Date.parse('2026-11-04T00:00:00Z') + fake.sent.length * 1000,
    ).toISOString();
    const parts = url.pathname.split('/').slice(1).map(decodeURIComponent);
    const input = (body as { entry?: Partial<CatalogEntry> } | undefined)?.entry ?? {};
    fake.isDemoBase = false;
    if (method === 'DELETE' && url.searchParams.get('scope') === 'demo-section') {
      fake.catalog = demoEntries();
      fake.updatedAt = null;
      fake.isDemoBase = true;
      return env(catalogView());
    }
    fake.updatedAt = now;
    if (method === 'POST') {
      const created = entry(input.name ?? 'x', {
        ...input,
        updatedAt: now,
      } as Partial<CatalogEntry>);
      fake.catalog = [...fake.catalog, created];
      return env(created);
    }
    const id = parts[1] ?? '';
    if (method === 'PUT') {
      fake.catalog = fake.catalog.map((e) =>
        e.catalogId === id ? { ...e, ...input, catalogId: id, updatedAt: now } : e,
      );
      return env(fake.catalog.find((e) => e.catalogId === id));
    }
    fake.catalog = fake.catalog.filter((e) => e.catalogId !== id);
    return null;
  };
  return { apiGet, apiSend };
}
