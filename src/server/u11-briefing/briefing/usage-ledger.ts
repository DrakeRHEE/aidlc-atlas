// U36 UsageLedger (functional-design rules.md BR366.1, BR366.3-BR366.5; nfr-design
// performance-design.md PD-1, PD-1a, PD-6, reliability-design.md RD-1, RD-3, scalability-design.md
// SCD-2; logical-components.md LC-5). The instants of the calls that went out, one list for the
// whole app: a memory array and the section `briefing-usage` of the app data folder (written
// through the app-settings section queue, atomically).
//   - usage(now, limit): the count of the window from memory (instants far ahead are pulled to
//     now first, with one `briefing-usage-clock` line);
//   - reserve(now): adds now to memory synchronously (the POST's step 11) and gives a token;
//   - persist(): writes the memory list, cut to the window and to 200 (step 12); it rejects on a
//     write failure and the caller takes the reservation back;
//   - release(token): takes one reservation out of memory (a call that never went out); the
//     caller writes again with persist().
// A broken file is the section store's case (renamed beside) and the ledger starts empty with one
// `briefing-usage-reset` line. Nothing but instants is kept - no scope, language or model.
import { logBriefing, type BriefingLogger } from './service.ts';
import type { BriefingSettingsSections } from './settings-store.ts';
import type { BriefingUsage } from '../../../shared/contracts/index.ts';
import { countInWindow, LEDGER_MAX, normalize, usageOf } from './usage-window.ts';

/** C10 section name (SECTION_OWNERS: u36-briefing-controls). */
export const USAGE_SECTION = 'briefing-usage';

/** The section methods the ledger uses; `recovered` tells a broken file apart from none. */
export interface UsageSections extends BriefingSettingsSections {
  recovered?(): readonly { readonly section: string }[];
}

interface UsageFile {
  readonly sentAt: readonly string[];
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const EMPTY: UsageFile = { sentAt: [] };

/** RD-1: the saved list, or null (broken) - another version, an unknown field, a bad instant. */
export function parseUsage(raw: Record<string, unknown>): UsageFile | null {
  if (raw.schemaVersion !== 1) return null;
  if (Object.keys(raw).some((k) => k !== 'schemaVersion' && k !== 'sentAt')) return null;
  const list = raw.sentAt ?? [];
  if (!Array.isArray(list) || list.length > LEDGER_MAX * 5) return null;
  const ok = list.every(
    (at) => typeof at === 'string' && ISO.test(at) && !Number.isNaN(Date.parse(at)),
  );
  return ok ? { sentAt: [...(list as string[])] } : null;
}

interface Held {
  readonly token: number;
  readonly at: string;
}

const brokenCount = (sections: UsageSections): number =>
  (sections.recovered?.() ?? []).filter((r) => r.section === USAGE_SECTION).length;

export class UsageLedger {
  private held: Held[];
  private nextToken = 1;
  private readonly sections: UsageSections;
  private readonly now: () => number;
  private readonly logger: BriefingLogger | undefined;

  private constructor(
    sections: UsageSections,
    first: readonly string[],
    options: { readonly now: () => number; readonly logger?: BriefingLogger },
  ) {
    this.sections = sections;
    this.now = options.now;
    this.logger = options.logger;
    this.held = first.map((at) => ({ token: 0, at }));
  }

  /** Reads the section once (start-up); a broken file gives an empty ledger and one warn line. */
  static async open(
    sections: UsageSections,
    options: { readonly now: () => number; readonly logger?: BriefingLogger },
  ): Promise<UsageLedger> {
    const before = brokenCount(sections);
    const file = await sections.readParsedSection(USAGE_SECTION, parseUsage, { ...EMPTY });
    if (brokenCount(sections) > before) {
      logBriefing(options.logger, { event: 'briefing-usage-reset', reason: 'broken' });
    }
    const ledger = new UsageLedger(sections, file.sentAt, options);
    ledger.pull(options.now());
    return ledger;
  }

  /** RD-3: instants farther than now + 24 hours become now (one line with the count). */
  private pull(now: number): void {
    const { sentAt, pulled } = normalize(
      this.held.map((h) => h.at),
      now,
    );
    if (pulled === 0) return;
    this.held = this.held.map((h, i) => ({ token: h.token, at: sentAt[i]! }));
    logBriefing(this.logger, { event: 'briefing-usage-clock', pulled });
  }

  /** BR366.1, BR366.2: the count of the window ending at now. */
  usage(now: number, limit: number): BriefingUsage {
    this.pull(now);
    return usageOf(
      this.held.map((h) => h.at),
      now,
      limit,
    );
  }

  /** BR366.3 (step 11): now joins the memory list at once; the token takes it back. */
  reserve(now: number): number {
    const token = this.nextToken++;
    this.held.push({ token, at: new Date(now).toISOString() });
    return token;
  }

  /** PD-1a, RD-1: one reservation out of memory (written by the next persist()). */
  release(token: number): void {
    this.held = this.held.filter((h) => h.token !== token);
  }

  /** How many instants memory holds (tests). */
  get size(): number {
    return this.held.length;
  }

  /** BR366.3 (step 12): the memory list, cut to the window and to 200, written atomically. */
  async persist(): Promise<void> {
    await this.sections.updateSection(USAGE_SECTION, parseUsage, { ...EMPTY }, () => {
      const now = this.now();
      const inside = this.held
        .filter((h) => countInWindow([h.at], now) === 1)
        .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
      this.held = inside.slice(Math.max(0, inside.length - LEDGER_MAX));
      return { sentAt: this.held.map((h) => h.at) };
    });
  }
}
