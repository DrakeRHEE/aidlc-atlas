// Learned rule spread (BR67.1, BR67.2, FR16.4). The learned lines are the rule lines U2 read
// from each space's memory files that carry '(learned YYYY-MM-DD)', from team, project and
// phase files (org.md is the framework's default and left out). Lines whose comparison text
// is the same form one group: NFKC, lower case, runs of white space as one space, outer white
// space and trailing dots removed. A group counts distinct spaces (two files of one space
// once) and keeps the text of its earliest line (learnedAt, then spaceKey).
import type {
  LearnedRuleFile,
  RuleGroup,
  RuleLine,
  RuleSpaceCount,
  RuleSpreadAnalytics,
} from '../../../shared/contracts/index.ts';
import { byCodeUnit } from './inputs.ts';

/** One space's rule lines with its keys (spaceKey = projectKey/space, the U3 team key). */
export interface RuleSpace {
  readonly spaceKey: string;
  /** project name / space name. */
  readonly label: string;
  readonly rules: readonly RuleLine[];
}

const LEARNED_FILES: readonly LearnedRuleFile[] = ['team', 'project', 'phase'];

/** BR67.2: the comparison text of a rule line. */
export function comparisonText(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.+$/, '')
    .trim();
}

interface Line {
  readonly text: string;
  readonly spaceKey: string;
  readonly learnedAt: string;
  readonly file: LearnedRuleFile;
}

const isLearnedFile = (file: RuleLine['file']): file is LearnedRuleFile =>
  (LEARNED_FILES as readonly string[]).includes(file);

const earlier = (a: Line, b: Line): boolean =>
  a.learnedAt < b.learnedAt || (a.learnedAt === b.learnedAt && a.spaceKey < b.spaceKey);

/** BR67.2 order: more spaces first, then the earlier first learned date, then the text. */
export function compareGroups(a: RuleGroup, b: RuleGroup): number {
  if (a.spaceCount !== b.spaceCount) return b.spaceCount - a.spaceCount;
  return byCodeUnit(a.firstLearnedAt, b.firstLearnedAt) || byCodeUnit(a.text, b.text);
}

export function analyzeRuleSpread(spaces: readonly RuleSpace[]): RuleSpreadAnalytics {
  const groups = new Map<string, Line[]>();
  const bySpace: RuleSpaceCount[] = [];
  for (const space of spaces) {
    let learnedCount = 0;
    for (const rule of space.rules) {
      if (rule.learnedAt === null || !isLearnedFile(rule.file)) continue;
      const key = comparisonText(rule.text);
      if (key === '') continue;
      learnedCount += 1;
      const line: Line = {
        text: rule.text,
        spaceKey: space.spaceKey,
        learnedAt: rule.learnedAt,
        file: rule.file,
      };
      const list = groups.get(key);
      if (list) list.push(line);
      else groups.set(key, [line]);
    }
    if (learnedCount > 0) {
      bySpace.push({ spaceKey: space.spaceKey, label: space.label, learnedCount });
    }
  }
  const out: RuleGroup[] = [];
  for (const lines of groups.values()) {
    let first = lines[0]!;
    for (const line of lines) if (earlier(line, first)) first = line;
    const spaceKeys = [...new Set(lines.map((l) => l.spaceKey))].sort(byCodeUnit);
    const files = LEARNED_FILES.filter((f) => lines.some((l) => l.file === f));
    out.push({
      text: first.text,
      spaces: spaceKeys,
      spaceCount: spaceKeys.length,
      firstLearnedAt: first.learnedAt,
      files,
    });
  }
  bySpace.sort((a, b) => b.learnedCount - a.learnedCount || byCodeUnit(a.spaceKey, b.spaceKey));
  return { groups: out.sort(compareGroups), bySpace };
}
