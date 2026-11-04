// Typed in-memory stand-in for the U1-U3 API used by the U3 screen tests (unit-test-
// instructions.md: the API client is swapped for test responses; Cloudscape renders for
// real). Built on the U1 fake (tree paths) and the C2/C4 contract types.
import type {
  CloneAttribution,
  DashboardCounts,
  Envelope,
  IntentFacets,
  IntentSummary,
  Meta,
  OrgAssignment,
  OrgSummary,
  PeopleMapping,
  PeopleMetaExtra,
  PeopleView,
  PersonSummary,
  ProjectDetail,
  ReadStatus,
  SearchHit,
  SpaceDetail,
} from '../../../src/shared/contracts/index.ts';
import { ApiClientError } from '../../../src/web/api/client.ts';
import { demoData, fakeApi } from '../../u1-walking-skeleton/web/helpers/fake-api.ts';

export interface FakeU3 {
  dataMode: 'demo' | 'real';
  dashboard: DashboardCounts;
  projects: Record<string, ProjectDetail>;
  spaces: Record<string, SpaceDetail>;
  intents: IntentSummary[];
  facets: IntentFacets;
  search: (q: string) => SearchHit[];
  people: PeopleView;
  peopleMeta: Omit<PeopleMetaExtra, 'peoplePage' | 'unresolvedPage'>;
  mapping: PeopleMapping;
  assignments: OrgAssignment[];
  /** The next PUT /people/mapping fails with this error. */
  failMapping: ApiClientError | null;
  gets: string[];
  sent: Array<{ method: string; path: string; body: unknown }>;
  /** Pending /search answers, when set (tests release them in any order). */
  holdSearch: boolean;
  held: Array<{ q: string; release: () => void }>;
}

export const org = (
  orgKey: string,
  displayName: string,
  extra: Partial<OrgSummary> = {},
): OrgSummary => ({
  orgKey,
  name: displayName,
  host: orgKey === 'unassigned' ? null : 'github.com',
  isUnassigned: orgKey === 'unassigned',
  projectCount: 1,
  intentCount: 2,
  displayName,
  kind: orgKey === 'unassigned' ? 'unassigned' : orgKey.startsWith('admin/') ? 'admin' : 'auto',
  ...extra,
});

export function project(overrides: Partial<ProjectDetail> = {}): ProjectDetail {
  return {
    projectKey: 'github.com/demo-platform/orders',
    name: 'orders',
    orgKey: 'github.com/demo-platform',
    orgSource: 'auto',
    harnesses: ['claude'],
    spaceCount: 2,
    intentCount: 3,
    autoOrgKey: 'github.com/demo-platform',
    unassignedReason: null,
    repositories: ['github.com/demo-platform/orders'],
    sources: [{ sourceId: 'demo:orders', kind: 'demo-fixture', role: 'primary' }],
    orgName: 'demo-platform',
    spaces: [],
    ...overrides,
  };
}

export const summaries = (): IntentSummary[] =>
  demoData().intents.map(({ phaseProgress: _p, ...rest }) => rest);

export function attribution(
  overrides: Partial<CloneAttribution> & { cloneId: string },
): CloneAttribution {
  return {
    projectKey: 'github.com/demo-platform/orders',
    projectName: 'orders',
    personId: null,
    displayName: null,
    basis: 'unresolved',
    isBot: false,
    evidence: 'Git 이력 없음(아직 커밋 안 됨)',
    gitAuthors: [],
    unknownReason: 'not-committed',
    ...overrides,
  };
}

export const person = (
  overrides: Partial<PersonSummary> & { personId: string },
): PersonSummary => ({
  displayName: 'Kim Minji',
  emails: ['kim@example.com'],
  origin: 'mapping',
  cloneCount: 1,
  ...overrides,
});

export function makeFake(): FakeU3 {
  const kim = person({ personId: 'p-000000000001' });
  const park = person({
    personId: 'p-000000000002',
    displayName: 'Park Seoyeon',
    emails: ['park@example.com'],
  });
  const parkGit = person({
    personId: 'git:seoyeon@example.com',
    displayName: 'park seoyeon',
    emails: ['seoyeon@example.com'],
    origin: 'git',
  });
  return {
    dataMode: 'demo',
    dashboard: {
      orgCount: 2,
      projectCount: 3,
      spaceCount: 5,
      intentCount: 6,
      inFlightCount: 4,
      unassignedProjectCount: 1,
      orgs: [
        org('github.com/demo-data', 'demo-data', { intentCount: 2 }),
        org('github.com/demo-platform', 'demo-platform', { intentCount: 3 }),
        org('unassigned', '미분류', { intentCount: 1 }),
      ],
    },
    projects: {},
    spaces: {},
    intents: summaries(),
    facets: {
      orgs: [
        { value: 'github.com/demo-data', label: 'demo-data' },
        { value: 'github.com/demo-platform', label: 'demo-platform' },
      ],
      projects: [
        { value: 'github.com/demo-platform/orders', label: 'orders', context: 'demo-platform' },
      ],
      spaces: [
        { value: 'github.com/demo-platform/orders/default', label: 'default', context: 'orders' },
      ],
      statuses: ['in-flight', 'complete'],
      scopes: ['feature', 'mvp'],
      harnesses: ['claude'],
    },
    search: () => [],
    people: {
      people: [kim, park, parkGit],
      unresolvedClones: [attribution({ cloneId: 'c21ec8c54d10-4e92ffbd550b' })],
      attributions: [
        attribution({
          cloneId: 'd72960f85ba5-aadeae2f1546',
          personId: kim.personId,
          displayName: 'Kim Minji',
          basis: 'mapping',
          evidence: '매핑표: 클론 연결',
          unknownReason: null,
        }),
        attribution({
          cloneId: '17a6515ecb72-b36ee2a89f32',
          personId: parkGit.personId,
          displayName: 'park seoyeon',
          basis: 'git',
          evidence: '최초 커밋 작성자 seoyeon@example.com (파일 1개)',
          gitAuthors: [{ name: 'park seoyeon', email: 'seoyeon@example.com', files: 1 }],
          unknownReason: null,
        }),
        attribution({ cloneId: 'c21ec8c54d10-4e92ffbd550b' }),
      ],
      mergeSuggestions: [
        { normalizedName: 'parkseoyeon', personIds: [parkGit.personId, park.personId] },
      ],
    },
    peopleMeta: { unresolvedClones: 1, unresolvedBots: 0, demoMappingBroken: false },
    mapping: {
      people: [
        { personId: kim.personId, displayName: 'Kim Minji', emails: ['kim@example.com'] },
        { personId: park.personId, displayName: 'Park Seoyeon', emails: ['park@example.com'] },
      ],
      cloneLinks: [{ cloneId: 'd72960f85ba5-aadeae2f1546', personId: kim.personId }],
      botOverrides: [],
      updatedAt: null,
    },
    assignments: [],
    failMapping: null,
    gets: [],
    sent: [],
    holdSearch: false,
    held: [],
  };
}

const PAGE = 20;

/** apiGet and apiSend implementations over the fake. */
export function fakeHandlers(fake: FakeU3) {
  const u1 = fakeApi(demoData());
  const meta = (page?: Meta['page']): Meta => ({
    dataMode: fake.dataMode,
    snapshotId: 'snap-u3',
    readAt: '2026-11-01T00:00:01.000Z',
    partial: false,
    failedSources: [],
    ...(page ? { page } : {}),
  });
  const env = <T>(data: T, page?: Meta['page']): Envelope<T> => ({ data, meta: meta(page) });
  const notFound = () => new ApiClientError('NOT_FOUND', 404, 'req-404');

  const apiGet = async (path: string): Promise<Envelope<unknown>> => {
    fake.gets.push(path);
    const url = new URL(path, 'http://test');
    const parts = url.pathname.split('/').slice(1).map(decodeURIComponent);
    const q = url.searchParams;
    if (url.pathname === '/status') {
      const status: ReadStatus = {
        state: 'idle',
        lastStartedAt: meta().readAt,
        lastSuccessAt: meta().readAt,
        lastFailureAt: null,
        autoIntervalMinutes: 5,
        unreadableLines: 0,
        settingsDataMode: fake.dataMode,
      };
      return env(status);
    }
    if (url.pathname === '/settings') {
      return env({
        language: 'ko',
        theme: 'light',
        dataMode: fake.dataMode,
        autoIntervalMinutes: 5,
        recoveredSections: [],
      });
    }
    if (url.pathname === '/sources') return env([]);
    if (url.pathname === '/dashboard') return env(fake.dashboard);
    if (url.pathname === '/orgs') return env(fake.dashboard.orgs);
    if (parts[0] === 'projects' && parts.length === 2) {
      const found = fake.projects[parts[1] ?? ''];
      if (!found) throw notFound();
      return env(found);
    }
    if (parts[0] === 'spaces' && parts.length === 2) {
      const found = fake.spaces[parts[1] ?? ''];
      if (!found) throw notFound();
      return env(found, { page: 1, pageSize: PAGE, total: found.intents.length });
    }
    if (url.pathname === '/intents/facets') return env(fake.facets);
    if (url.pathname === '/intents') {
      const page = Number(q.get('page') ?? '1');
      const matching = fake.intents.filter(
        (i) =>
          (!q.get('orgKey') || i.orgKey === q.get('orgKey')) &&
          (!q.get('scope') || i.scope === q.get('scope')) &&
          (!q.get('status') ||
            (q.get('status') === 'in-flight'
              ? i.status === 'in-flight'
              : i.status === q.get('status'))),
      );
      return env(matching.slice((page - 1) * PAGE, page * PAGE), {
        page,
        pageSize: PAGE,
        total: matching.length,
      });
    }
    if (url.pathname === '/search') {
      const word = q.get('q') ?? '';
      if (!fake.holdSearch) return env(fake.search(word));
      return new Promise((resolve) => {
        fake.held.push({ q: word, release: () => resolve(env(fake.search(word))) });
      });
    }
    if (url.pathname === '/people') {
      const page = Number(q.get('page') ?? '1');
      const unresolvedPage = Number(q.get('unresolvedPage') ?? '1');
      return {
        data: fake.people,
        meta: {
          ...meta(),
          ...fake.peopleMeta,
          peoplePage: { page, pageSize: 50, total: fake.people.people.length },
          unresolvedPage: {
            page: unresolvedPage,
            pageSize: 50,
            total: fake.people.unresolvedClones.length,
          },
        },
      } as Envelope<unknown>;
    }
    if (url.pathname === '/people/mapping') return env(fake.mapping);
    if (url.pathname === '/org-assignments') return env(fake.assignments);
    if (
      url.pathname === `/orgs/${encodeURIComponent('unassigned')}/projects` ||
      (parts[0] === 'orgs' && parts[1] === 'unassigned')
    ) {
      return env(Object.values(fake.projects).filter((p) => p.orgKey === 'unassigned'));
    }
    return u1.apiGet(path);
  };

  const apiSend = async (
    method: string,
    path: string,
    body?: unknown,
  ): Promise<Envelope<unknown> | null> => {
    fake.sent.push({ method, path, body });
    if (method === 'PUT' && path === '/people/mapping') {
      if (fake.failMapping) throw fake.failMapping;
      const request = body as { mapping: Omit<PeopleMapping, 'updatedAt'> };
      fake.mapping = { ...request.mapping, updatedAt: '2026-11-03T00:00:00.000Z' };
      return env(fake.mapping);
    }
    if (method === 'DELETE' && path === '/people/mapping') return env(fake.mapping);
    if (method === 'PUT' && path === '/org-assignments') {
      const req = body as { projectKey: string; orgKey?: string; orgName?: string };
      const saved: OrgAssignment = {
        projectKey: req.projectKey,
        orgKey: req.orgKey ?? `admin/${(req.orgName ?? '').toLowerCase()}`,
        orgName: req.orgName ?? req.orgKey ?? '',
        assignedAt: '2026-11-03T00:00:00.000Z',
        inSnapshot: true,
      };
      fake.assignments = [
        ...fake.assignments.filter((a) => a.projectKey !== req.projectKey),
        saved,
      ];
      return env(saved);
    }
    if (method === 'DELETE' && path.startsWith('/org-assignments/')) {
      const key = decodeURIComponent(path.slice('/org-assignments/'.length));
      fake.assignments = fake.assignments.filter((a) => a.projectKey !== key);
      return null;
    }
    throw new Error(`fake api: unexpected ${method} ${path}`);
  };

  return { apiGet, apiSend };
}
