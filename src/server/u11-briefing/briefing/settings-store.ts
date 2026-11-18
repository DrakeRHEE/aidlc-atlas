// U35 BriefingSettingsStore (functional-design rules.md BR355; nfr-design reliability-design.md RD-5,
// performance-design.md section 4; logical-components.md LC-8; ADR-004). The section `briefing` of
// the app data folder, read once at start-up into a memory copy: every briefing request reads the
// copy (no file read per request). A PUT goes through the section's write queue: the change is
// checked against the latest saved value inside the queue (a refused change writes nothing), and
// the copy changes only after the atomic write succeeded. A broken file is the section store's
// case - renamed, one warn line without values, the defaults (sections.ts).
// The app settings come in as a structural type only (u11-briefing imports no app-settings file).
import {
  DEFAULT_BRIEFING_SETTINGS,
  mergeUpdate,
  parseBriefingSettings,
  type BriefingSettingsValue,
  type MergeResult,
} from './settings-rules.ts';

/** C10 section name (SECTION_OWNERS: u35-bedrock-client). */
export const BRIEFING_SECTION = 'briefing';

type Parse<T> = (raw: Record<string, unknown>) => T | null;

/** The two AppSettings section methods this store uses (structural). */
export interface BriefingSettingsSections {
  readParsedSection<T extends object>(name: string, parse: Parse<T>, defaults: T): Promise<T>;
  updateSection<T extends object>(
    name: string,
    parse: Parse<T>,
    defaults: T,
    change: (current: T) => T,
  ): Promise<T>;
}

/** Thrown inside the section queue only, so a refused change writes nothing. */
class Refused extends Error {
  readonly result: MergeResult;
  constructor(result: MergeResult) {
    super('refused');
    this.result = result;
  }
}

export class BriefingSettingsStore {
  private copy: BriefingSettingsValue;
  private readonly sections: BriefingSettingsSections;
  private readonly secrets: readonly string[];
  private readonly parse: Parse<BriefingSettingsValue>;

  private constructor(
    sections: BriefingSettingsSections,
    secrets: readonly string[],
    first: BriefingSettingsValue,
  ) {
    this.sections = sections;
    this.secrets = secrets;
    this.copy = first;
    this.parse = (raw) => parseBriefingSettings(raw, secrets);
  }

  /**
   * Reads the section once. `secrets` are the token values main.ts gathered at start-up (BR355.2
   * (3)); they are compared, never stored or logged.
   */
  static async open(
    sections: BriefingSettingsSections,
    secrets: readonly string[],
  ): Promise<BriefingSettingsStore> {
    const parse: Parse<BriefingSettingsValue> = (raw) => parseBriefingSettings(raw, secrets);
    const first = await sections.readParsedSection(BRIEFING_SECTION, parse, {
      ...DEFAULT_BRIEFING_SETTINGS,
    });
    return new BriefingSettingsStore(sections, secrets, first);
  }

  /** The memory copy (performance-design.md section 4). */
  current(): BriefingSettingsValue {
    return this.copy;
  }

  /**
   * U36 (security-design.md SD-3): the PUT's three fields over the memory copy, judged without
   * writing - the settings route checks both sections before it writes either of them.
   */
  check(raw: unknown): MergeResult {
    return mergeUpdate(this.copy, raw, this.secrets);
  }

  /** U36: the start-up token values (the consent texts of a PUT are checked against them too). */
  get tokenValues(): readonly string[] {
    return this.secrets;
  }

  /**
   * C53 PUT: the sent fields over the latest saved value. A refusal comes back as a value and
   * writes nothing; a write failure rejects (500) and leaves the copy as it was (RD-5).
   */
  async save(raw: unknown): Promise<MergeResult> {
    try {
      const saved = await this.sections.updateSection(
        BRIEFING_SECTION,
        this.parse,
        { ...DEFAULT_BRIEFING_SETTINGS },
        (latest) => {
          const result = mergeUpdate(latest, raw, this.secrets);
          if (!result.ok) throw new Refused(result);
          return result.value;
        },
      );
      this.copy = saved;
      return { ok: true, value: saved };
    } catch (err) {
      if (err instanceof Refused) return err.result;
      throw err;
    }
  }
}
