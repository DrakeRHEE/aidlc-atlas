// U12 test helper: made-up audit texts of stage completions with a Cost USD field, in the
// real record shape (parsed by the real U2 parser through the U5 cost builder).

export interface Completion {
  /** UTC ISO instant of the STAGE_COMPLETED entry. */
  readonly at: string;
  readonly stage: string;
  /** Two-decimal USD text, or null for an unpriced stage ('null'). */
  readonly usd: string | null;
}

/** One audit file holding the given completions. */
export function costAudit(completions: readonly Completion[]): string {
  const blocks = completions.map((c) =>
    [
      '## Stage Completion',
      `**Timestamp**: ${c.at}`,
      '**Event**: STAGE_COMPLETED',
      `**Stage**: ${c.stage}`,
      `**Cost USD**: ${c.usd ?? 'null'}`,
      `**By Model**: ${c.usd === null ? 'future-model-9=null' : `opus-5-5=${c.usd}`}`,
      ...(c.usd === null ? [] : [`**By Agent**: main=${c.usd}`]),
      '',
      '---',
      '',
    ].join('\n'),
  );
  return ['# AI-DLC Audit Log', '', ...blocks].join('\n');
}

/** An audit file with one completed stage and no cost field (a no-info intent). */
export function noCostAudit(at: string): string {
  return [
    '# AI-DLC Audit Log',
    '',
    '## Stage Completion',
    `**Timestamp**: ${at}`,
    '**Event**: STAGE_COMPLETED',
    '**Stage**: requirements-analysis',
    '',
    '---',
    '',
  ].join('\n');
}
