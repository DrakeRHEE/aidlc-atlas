// Quality signals (BR65.1, BR65.2, FR16.2). Week buckets (Monday start) for periods up to 92
// days, month buckets for longer periods or all time; dates in the server's time zone. Reviews
// are the REVIEW_COMPLETED points (kind review) with their verdict; findings are the finding
// dispositions of the approvals (kind approved) only - the separate disposition points (D)
// repeat the same records and are not counted again. Coverage is not in the records ('none').
import type {
  QualityAnalytics,
  QualityBucket,
  QualityGranularity,
} from '../../../shared/contracts/index.ts';
import { inPeriod, msOf, type CalcIntent } from './inputs.ts';
import { bucketIndexOf, buckets, granularityOf, localDateOf, type Bucket } from './period.ts';

export interface QualityInput {
  readonly intents: readonly CalcIntent[];
  /** The checked dates, or null for all time. */
  readonly from: string | null;
  readonly to: string | null;
  readonly startMs: number;
  readonly endMs: number;
  readonly now: number;
  readonly timeZone: string;
}

type SeverityField = 'findingsCritical' | 'findingsMajor' | 'findingsMinor' | 'findingsOther';

/** BR65.1: the severity text (case ignored) as a bucket field; anything else is "other". */
export function severityField(severity: string | null): SeverityField {
  switch (severity?.trim().toLowerCase()) {
    case 'critical':
      return 'findingsCritical';
    case 'major':
      return 'findingsMajor';
    case 'minor':
      return 'findingsMinor';
    default:
      return 'findingsOther';
  }
}

type MutableBucket = { -readonly [K in keyof QualityBucket]: QualityBucket[K] };

const emptyBucket = (b: Bucket, granularity: QualityGranularity): MutableBucket => ({
  bucketStart: b.bucketStart,
  bucketEnd: b.bucketEnd,
  granularity,
  reviews: 0,
  notReady: 0,
  findingsCritical: 0,
  findingsMajor: 0,
  findingsMinor: 0,
  findingsOther: 0,
  coverage: 'none',
});

/** The first and last date of all time: the earliest audit entry's month to now's. */
function allTimeRange(input: QualityInput): { from: string; to: string } | null {
  let first = Number.POSITIVE_INFINITY;
  for (const intent of input.intents) {
    if (intent.auditTimes.length > 0 && intent.auditTimes[0]! < first)
      first = intent.auditTimes[0]!;
  }
  if (!Number.isFinite(first)) return null;
  const from = localDateOf(first, input.timeZone);
  const to = localDateOf(Math.max(first, input.now), input.timeZone);
  return { from, to };
}

export function analyzeQuality(input: QualityInput): QualityAnalytics {
  const granularity = granularityOf(input.from, input.to);
  const range =
    input.from !== null && input.to !== null
      ? { from: input.from, to: input.to }
      : allTimeRange(input);
  if (range === null) return { granularity, buckets: [], coverage: 'none' };
  const list = buckets(range.from, range.to, granularity);
  const out = list.map((b) => emptyBucket(b, granularity));
  for (const intent of input.intents) {
    for (const e of intent.events) {
      if (e.kind !== 'review' && e.kind !== 'approved') continue;
      const t = msOf(e.occurredAt);
      if (!inPeriod(t, input.startMs, input.endMs)) continue;
      const bucket = out[bucketIndexOf(list, localDateOf(t, input.timeZone))];
      if (!bucket) continue;
      if (e.kind === 'review') {
        bucket.reviews += 1;
        if (e.verdict === 'NOT-READY') bucket.notReady += 1;
      } else {
        for (const d of e.findingDispositions) bucket[severityField(d.severity)] += 1;
      }
    }
  }
  return { granularity, buckets: out, coverage: 'none' };
}
