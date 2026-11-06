// U9 status -> shared colour meaning (C15 "status -> 공통 색", C25) and the badge text of a row
// (BR93.1; AC1.3.1-AC1.3.6). Verdict rows, and NFR rows judged by verdicts, use verdict.*; every
// other row uses trace.*. A kind or status the screen does not know is drawn as unknown, never
// with the value as a message key (contract ownership rule, security-design.md section 4).
import {
  TRACE_NODE_KINDS,
  TRACE_NODE_STATUSES,
  type TraceNodeView,
} from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';
import type { SemanticMeaning } from '../app-shell/visual/index.ts';

const TRACE: Readonly<Record<string, SemanticMeaning>> = {
  linked: 'trace.linked',
  partial: 'trace.partial',
  broken: 'trace.broken',
  deferred: 'trace.deferred',
  'not-applicable': 'trace.not-applicable',
  'cannot-judge': 'trace.cannot-judge',
  'in-progress': 'trace.in-progress',
  unknown: 'trace.unknown',
  'unit-not-found': 'trace.unit-not-found',
  met: 'verdict.met',
  'not-met': 'verdict.not-met',
  unverified: 'verdict.unverified',
};

const VERDICT: Readonly<Record<string, SemanticMeaning>> = {
  met: 'verdict.met',
  'not-met': 'verdict.not-met',
  unverified: 'verdict.unverified',
  'not-applicable': 'verdict.not-applicable',
  unknown: 'verdict.unknown',
};

/** Stage names a marker row carries as its label (BR91.1 markers). */
const MARKER_STAGES: ReadonlySet<string> = new Set([
  'user-stories',
  'domain-design',
  'units-generation',
  'functional-design',
  'nfr-requirements',
  'code-generation',
]);

const isKnownStatus = (s: string): boolean =>
  (TRACE_NODE_STATUSES as readonly string[]).includes(s);
export const isKnownKind = (k: string): boolean =>
  (TRACE_NODE_KINDS as readonly string[]).includes(k);

type Row = Pick<TraceNodeView, 'kind' | 'status'>;

export function statusMeaning(node: Row): SemanticMeaning {
  if (node.kind === 'verdict') return VERDICT[node.status] ?? 'verdict.unknown';
  if (!isKnownStatus(node.status)) return 'trace.unknown';
  return TRACE[node.status] ?? 'trace.unknown';
}

/** A row that only says what is missing or how a link ends (no record ID of its own). */
export function isMarker(node: Pick<TraceNodeView, 'label' | 'childCount' | 'kind'>): boolean {
  return node.childCount === 0 && node.kind !== 'verdict' && MARKER_STAGES.has(node.label);
}

/** The badge text of a row: '' lets StatusBadge show the meaning's own name. */
export function statusText(
  t: Translate,
  node: Pick<TraceNodeView, 'kind' | 'status' | 'statusDetail'>,
): string {
  const detail = node.statusDetail ?? '';
  if (node.kind === 'verdict') {
    if (node.status === 'met' || node.status === 'not-met' || node.status === 'unverified') {
      return t(`u9.status.${node.status}`);
    }
    if (node.status === 'not-applicable') return t('u9.status.verdictNa');
    return t('u9.status.unknownVerdict', { detail });
  }
  if (!isKnownStatus(node.status)) return t('u9.status.unknown', { detail: node.status });
  if (node.status === 'unit-not-found') return t('u9.status.unit-not-found');
  if (detail === '') return '';
  switch (node.status) {
    case 'broken':
    case 'cannot-judge':
    case 'in-progress':
    case 'unknown':
    case 'deferred':
    case 'not-applicable':
      return t(`u9.status.${node.status}`, { detail });
    default:
      return '';
  }
}
