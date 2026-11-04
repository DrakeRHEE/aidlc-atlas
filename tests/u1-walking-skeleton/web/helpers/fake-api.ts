// A typed in-memory stand-in for the U1 API, used in place of apiGet (unit-test-instructions.md:
// the API client is swapped for test responses; Cloudscape components render for real).
import type {
  Envelope,
  IntentDetail,
  IntentSummary,
  Meta,
  OrgSummary,
  ProjectSummary,
  ReadStatus,
  SpaceSummary,
} from '../../../../src/shared/contracts/index.ts';

export interface FakeData {
  orgs: OrgSummary[];
  projects: ProjectSummary[];
  spaces: SpaceSummary[];
  intents: IntentDetail[];
  meta?: Partial<Meta>;
}

export function org(orgKey: string, name: string, isUnassigned = false): OrgSummary {
  return {
    orgKey,
    name,
    host: isUnassigned ? null : 'github.com',
    isUnassigned,
    projectCount: 1,
    intentCount: 0,
    // Added to C2 by U3 (BR16.6).
    displayName: isUnassigned ? '미분류' : name,
    kind: isUnassigned ? 'unassigned' : 'auto',
  };
}

export function project(orgKey: string, projectKey: string, name: string): ProjectSummary {
  return {
    projectKey,
    name,
    orgKey,
    orgSource: 'auto',
    harnesses: ['claude'],
    spaceCount: 1,
    intentCount: 0,
  };
}

export function space(p: ProjectSummary, name: string): SpaceSummary {
  return {
    spaceKey: `${p.projectKey}/${name}`,
    projectKey: p.projectKey,
    projectName: p.name,
    name,
    intentCount: 0,
    orgKey: p.orgKey,
  };
}

export function intent(
  s: SpaceSummary,
  orgName: string,
  label: string,
  overrides: Partial<IntentDetail> = {},
): IntentDetail {
  return {
    intentKey: `${s.spaceKey}/261001-${label}`,
    spaceKey: s.spaceKey,
    projectKey: s.projectKey,
    orgKey: s.orgKey,
    orgName,
    projectName: s.projectName,
    spaceName: s.name,
    label,
    scope: 'feature',
    status: 'in-flight',
    currentStage: 'requirements-analysis',
    startedAt: '2026-10-15T01:20:00.000Z',
    harness: 'claude',
    phaseProgress: { Initialization: 'Verified', Inception: 'Active' },
    ...overrides,
  };
}

/** Demo-shaped data: two organizations plus unassigned, three projects, five teams. */
export function demoData(): FakeData {
  const platform = org('github.com/demo-platform', 'demo-platform');
  const data = org('github.com/demo-data', 'demo-data');
  const none = org('unassigned', 'unassigned', true);
  const orders = project(platform.orgKey, 'github.com/demo-platform/orders', 'orders');
  const insights = project(data.orgKey, 'github.com/demo-data/insights', 'insights');
  const sandbox = project(none.orgKey, 'path:/work/sandbox', 'sandbox');
  const ordersDefault = space(orders, 'default');
  const payments = space(orders, 'payments');
  const insightsDefault = space(insights, 'default');
  const sandboxDefault = space(sandbox, 'default');
  const experiments = space(sandbox, 'experiments');
  return {
    // Deliberately not in display order: the UI sorts (BR5.1).
    orgs: [none, platform, data],
    projects: [orders, insights, sandbox],
    spaces: [payments, ordersDefault, insightsDefault, sandboxDefault, experiments],
    intents: [
      intent(sandboxDefault, 'unassigned', 'prompt-playground', {
        startedAt: '2026-10-28T03:15:00.000Z',
      }),
      intent(insightsDefault, 'demo-data', 'weekly-digest', {
        startedAt: '2026-10-25T06:00:00.000Z',
      }),
      intent(payments, 'demo-platform', 'refund-automation', {
        startedAt: '2026-10-20T08:45:00.000Z',
      }),
      intent(ordersDefault, 'demo-platform', 'checkout-redesign'),
      intent(ordersDefault, 'demo-platform', 'order-history-export', { status: 'complete' }),
      intent(insightsDefault, 'demo-data', 'usage-metrics-pipeline', { status: 'complete' }),
    ],
  };
}

const PAGE_SIZE = 20;

/** Builds an apiGet replacement answering the U1 paths from `data`. */
export function fakeApi(data: FakeData) {
  const meta: Meta = {
    dataMode: 'demo',
    snapshotId: 'snap-test',
    readAt: '2026-11-01T00:00:01.000Z',
    partial: false,
    failedSources: [],
    ...data.meta,
  };
  const ok = <T>(value: T, page?: Meta['page']): Envelope<T> => ({
    data: value,
    meta: page ? { ...meta, page } : meta,
  });
  const summary = ({ phaseProgress: _p, ...rest }: IntentDetail): IntentSummary => rest;
  const calls: string[] = [];

  async function apiGet(path: string): Promise<Envelope<unknown>> {
    calls.push(path);
    const url = new URL(path, 'http://test');
    const parts = url.pathname.split('/').slice(1).map(decodeURIComponent);
    if (url.pathname === '/status') {
      const status: ReadStatus = {
        state: 'idle',
        lastStartedAt: meta.readAt,
        lastSuccessAt: meta.readAt,
        lastFailureAt: null,
        autoIntervalMinutes: 5,
        unreadableLines: 0,
        settingsDataMode: meta.dataMode,
      };
      return ok(status);
    }
    // U2 routes the shell's top bar asks for (C3).
    if (url.pathname === '/settings') {
      return ok({
        language: 'ko',
        theme: 'light',
        dataMode: meta.dataMode,
        autoIntervalMinutes: 5,
        recoveredSections: [],
      });
    }
    if (url.pathname === '/sources') return ok([]);
    // U7 (C8): the demo guide's featured targets; the sample mode notice asks once per
    // dataVersion. Nothing to point at, and the app repository itself is not a source here.
    if (url.pathname === '/demo/featured') {
      return ok({
        mode: meta.dataMode,
        featuredProjectKey: null,
        featuredIntentKey: null,
        featuredPersonId: null,
        basis: 'none',
        selfIncluded: false,
      });
    }
    if (url.pathname === '/orgs') return ok(data.orgs);
    if (parts[0] === 'orgs') return ok(data.projects.filter((p) => p.orgKey === parts[1]));
    if (parts[0] === 'projects') return ok(data.spaces.filter((s) => s.projectKey === parts[1]));
    if (parts[0] === 'intents' && parts.length === 2) {
      const found = data.intents.find((i) => i.intentKey === parts[1]);
      if (!found) throw new Error(`fake api: no intent ${parts[1]}`);
      return ok(found);
    }
    if (url.pathname === '/intents') {
      const q = url.searchParams;
      const page = Number(q.get('page') ?? '1');
      const matching = data.intents.filter(
        (i) =>
          (!q.get('orgKey') || i.orgKey === q.get('orgKey')) &&
          (!q.get('projectKey') || i.projectKey === q.get('projectKey')) &&
          (!q.get('spaceKey') || i.spaceKey === q.get('spaceKey')),
      );
      const items = matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(summary);
      return ok(items, { page, pageSize: PAGE_SIZE, total: matching.length });
    }
    throw new Error(`fake api: unexpected path ${path}`);
  }
  return { apiGet, calls };
}
