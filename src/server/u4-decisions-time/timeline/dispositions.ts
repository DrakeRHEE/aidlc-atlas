// BR26.9: Review Finding Dispositions of an approval, as recorded. Two item formats:
//   real: { id, status, decided_at_severity, artifact, reviewed_record, ... }
//   demo: { id, disposition, note }
// The status text is kept as written ('Accepted risk', 'accepted-risk', ...); the screen
// groups it with dispositionKind() from the contracts. A text that is not
// { dispositions: [...] } JSON is "broken": no D point, the raw text stays on the approval.
import type { FindingDisposition } from '../../../shared/contracts/index.ts';

export type DispositionsRead =
  { readonly ok: true; readonly items: FindingDisposition[] } | { readonly ok: false };

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value : null;

function toItem(value: unknown): FindingDisposition | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  const findingId = text(item.id);
  const status = text(item.status) ?? text(item.disposition);
  if (findingId === null || status === null) return null;
  return {
    findingId,
    status,
    severity: text(item.decided_at_severity) ?? text(item.severity),
    artifact: text(item.artifact),
    note: text(item.note),
  };
}

export function parseDispositions(raw: string | undefined): DispositionsRead | null {
  if (raw === undefined || raw.trim() === '') return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { ok: false };
  }
  const list = (value as { dispositions?: unknown } | null)?.dispositions;
  if (!Array.isArray(list)) return { ok: false };
  const items = list.map(toItem);
  if (items.some((i) => i === null)) return { ok: false };
  return { ok: true, items: items as FindingDisposition[] };
}
