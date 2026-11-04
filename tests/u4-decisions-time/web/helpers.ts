// Screen-test data for U4 (unit-test-instructions.md: the API client is swapped for test
// answers; Cloudscape renders for real). The C5 answers are built by the real U4 builder from
// the real-shape fixtures, so the screens see exactly the shapes the server sends.
import type {
  DecisionEvent,
  DecisionHit,
  Envelope,
  IntentDetail,
  IntentTotals,
  Meta,
  OutputContent,
  StageChecklistItem,
  StageOutputFile,
  Totals,
} from '../../../src/shared/contracts/index.ts';
import { participationSegments } from '../../../src/shared/time-rules/index.ts';
import type { ReviewCopy } from '../../../src/server/record-reader/index.ts';
import { buildTimeline } from '../../../src/server/u4-decisions-time/timeline/build.ts';
import type { Timeline } from '../../../src/server/u4-decisions-time/timeline/types.ts';
import type { DetailData } from '../../../src/web/u4-decisions-time/detail-context.tsx';
import { ApiClientError } from '../../../src/web/api/client.ts';
import { fakeHandlers, makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { KIM, PARK, peopleTable, readFixture, sampleIntent } from '../fixtures/timeline-builder.ts';

export const CLONE_KIM = 'c0ffee000001-0000feed0k1m';
export const CLONE_PARK = 'c0ffee000001-0000feed0p4k';
export const CLONE_UNKNOWN = 'c0ffee000001-0000feed0unk';
export const people = peopleTable({ [CLONE_KIM]: KIM, [CLONE_PARK]: PARK });

export interface TimelineSpec {
  readonly dirName?: string;
  readonly audit: Readonly<Record<string, string>>;
  readonly checklist?: readonly StageChecklistItem[];
  readonly stageOutputs?: readonly StageOutputFile[];
  readonly reviewCopies?: readonly ReviewCopy[];
  readonly codeChanges?: ReadonlyArray<{ unit: string; writes: number }>;
}

export async function timelineOf(spec: TimelineSpec): Promise<Timeline> {
  const intent = await sampleIntent({
    ...spec,
    audit: spec.audit,
  });
  return buildTimeline(intent, people);
}

export const fixture = readFixture;

/** The U3 IntentDetail of a sample intent (header and breadcrumbs). */
export function intentDetail(timeline: Timeline, label = 'sample'): IntentDetail {
  const parts = timeline.intentKey.split('/');
  const spaceKey = parts.slice(0, -1).join('/');
  return {
    intentKey: timeline.intentKey,
    spaceKey,
    projectKey: timeline.projectKey,
    orgKey: 'github.com/demo-sample',
    orgName: 'demo-sample',
    projectName: 'shop',
    spaceName: parts[parts.length - 2] ?? 'default',
    label,
    scope: 'mvp',
    status: 'in-flight',
    currentStage: 'user-stories',
    startedAt: '2026-05-01T00:00:00.000Z',
    harness: 'claude',
    phaseProgress: { Inception: 'Active' },
  };
}

/** A DetailData value for rendering one detail component on its own. */
export function detailOf(timeline: Timeline, overrides: Partial<DetailData> = {}): DetailData {
  const now = Date.parse('2026-05-10T00:00:00Z');
  return {
    intentKey: timeline.intentKey,
    intent: intentDetail(timeline),
    runs: timeline.runs,
    checklist: timeline.checklist,
    hasAudit: timeline.hasAudit,
    events: timeline.events,
    eventsMeta: timeline.meta,
    outputs: timeline.outputs,
    now,
    segments: participationSegments(timeline.runs, timeline.events, now),
    selection: { stage: null, unit: null },
    eventId: null,
    outputPath: null,
    select: () => undefined,
    openEvent: () => undefined,
    openOutput: () => undefined,
    closeOutput: () => undefined,
    ...overrides,
  };
}

export interface FakeU4 {
  readonly timelines: Map<string, Timeline>;
  readonly contents: Map<string, OutputContent>;
  search: (query: URLSearchParams) => DecisionHit[];
  totals: Totals;
  intentTotals: IntentTotals[];
  recent: DecisionHit[];
  readonly gets: string[];
}

export function hit(event: DecisionEvent, label = 'sample'): DecisionHit {
  return {
    ...event,
    context: {
      intentKey: event.intentKey,
      intentLabel: label,
      spaceKey: 'github.com/demo-sample/shop/default',
      spaceName: 'default',
      projectKey: 'github.com/demo-sample/shop',
      projectName: 'shop',
      orgKey: 'github.com/demo-sample',
      orgName: 'demo-sample',
    },
  };
}

export function makeU4Fake(timelines: readonly Timeline[] = []): FakeU4 {
  return {
    timelines: new Map(timelines.map((t) => [t.intentKey, t])),
    contents: new Map(),
    search: () => [],
    totals: {
      elapsedHours: 4.1,
      waitHours: 1.6,
      humanDecisions: 12,
      aiReviews: 3,
      participants: 2,
      unresolvedParticipants: 1,
    },
    intentTotals: [],
    recent: [],
    gets: [],
  };
}

const META: Meta = {
  dataMode: 'demo',
  snapshotId: 'snap-u4',
  readAt: '2026-05-10T00:00:00.000Z',
  partial: false,
  failedSources: [],
};

/** apiGet over the U4 fake, falling back to the U3 (and U1) fakes for the other paths. */
export function u4Handlers(fake: FakeU4, u3Fake = makeFake()) {
  const u3 = fakeHandlers(u3Fake);
  const env = <T>(data: T, extra: Record<string, unknown> = {}): Envelope<T> =>
    ({ data, meta: { ...META, ...extra } }) as Envelope<T>;
  const notFound = () => new ApiClientError('NOT_FOUND', 404, 'req-404');
  const apiGet = async (path: string): Promise<Envelope<unknown>> => {
    fake.gets.push(path);
    const url = new URL(path, 'http://test');
    const parts = url.pathname.split('/').slice(1).map(decodeURIComponent);
    if (parts[0] === 'intents' && parts.length >= 2 && fake.timelines.has(parts[1] ?? '')) {
      const t = fake.timelines.get(parts[1]!)!;
      const rest = parts.slice(2).join('/');
      if (rest === '') return env(intentDetail(t));
      if (rest === 'stages') return env(t.runs, { checklist: t.checklist, hasAudit: t.hasAudit });
      if (rest === 'events') return env(t.events, { ...t.meta });
      if (rest === 'outputs') return env(t.outputs);
      if (rest === 'outputs/content') {
        const found = fake.contents.get(url.searchParams.get('path') ?? '');
        if (!found) throw notFound();
        return env(found);
      }
    }
    if (parts[0] === 'intents' && parts.length >= 3) throw notFound();
    if (url.pathname === '/decisions/search') {
      const items = fake.search(url.searchParams);
      const page = Number(url.searchParams.get('page') ?? '1');
      return env(items.slice((page - 1) * 20, page * 20), {
        page: { page, pageSize: 20, total: items.length },
      });
    }
    if (url.pathname === '/decisions/recent') return env(fake.recent);
    if (url.pathname === '/decisions/totals') {
      return url.searchParams.get('perIntent') === 'true'
        ? env(fake.intentTotals)
        : env(fake.totals);
    }
    return u3.apiGet(path);
  };
  return { apiGet, apiSend: u3.apiSend };
}

export { KIM, PARK };
