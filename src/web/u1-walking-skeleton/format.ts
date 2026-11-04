// Display helpers. Times arrive as UTC ISO strings and are shown in this computer's time
// zone (NFR8.1, BR5.2).
const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDateTime(iso: string | null, fallback: string): string {
  if (iso === null) return fallback;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? fallback : dateFormat.format(date);
}

const collator = new Intl.Collator('ko', { sensitivity: 'base', numeric: true });

/** BR5.1: names compared case-insensitively with the screen language's rules. */
export function byName<T>(name: (item: T) => string) {
  return (a: T, b: T): number => collator.compare(name(a), name(b));
}
