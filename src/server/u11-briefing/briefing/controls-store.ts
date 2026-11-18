// U36 BriefingControlsStore (functional-design rules.md BR361.1, BR362.3; nfr-design
// reliability-design.md RD-1, RD-2, security-design.md SD-3; logical-components.md LC-4). The new
// section `briefing-controls` of the app data folder - the switch, the period count limit and the
// last consent - read once at start-up into a memory copy (U35's settings-store way). U35's
// `briefing` section is never written here, so a rollback to U35 reads its file as it was and
// ignores this one. A save goes through the section's write queue; the copy changes only after the
// atomic write succeeded (a failed write rejects and keeps the copy). A broken file is the section
// store's case - renamed beside, one warn line without values, the defaults (off).
// The app settings come in as a structural type only (u11-briefing imports no app-settings file).
import { DEFAULT_CONTROLS, parseControls, type BriefingControlsValue } from './consent-rules.ts';
import type { BriefingSettingsSections } from './settings-store.ts';

/** C10 section name (SECTION_OWNERS: u36-briefing-controls). */
export const CONTROLS_SECTION = 'briefing-controls';

type Parse = (raw: Record<string, unknown>) => BriefingControlsValue | null;

export class BriefingControlsStore {
  private copy: BriefingControlsValue;
  private readonly sections: BriefingSettingsSections;
  private readonly parse: Parse;

  private constructor(
    sections: BriefingSettingsSections,
    parse: Parse,
    first: BriefingControlsValue,
  ) {
    this.sections = sections;
    this.parse = parse;
    this.copy = first;
  }

  /** Reads the section once; `secrets` are the start-up token values (compared, never kept). */
  static async open(
    sections: BriefingSettingsSections,
    secrets: readonly string[],
  ): Promise<BriefingControlsStore> {
    const parse: Parse = (raw) => parseControls(raw, secrets);
    const first = await sections.readParsedSection(CONTROLS_SECTION, parse, {
      ...DEFAULT_CONTROLS,
    });
    return new BriefingControlsStore(sections, parse, first);
  }

  /** The memory copy (every briefing request reads it; no file read per request). */
  current(): BriefingControlsValue {
    return this.copy;
  }

  /** Writes the whole value (already judged by mergeControlsUpdate); rejects on a write failure. */
  async save(value: BriefingControlsValue): Promise<BriefingControlsValue> {
    const saved = await this.sections.updateSection(
      CONTROLS_SECTION,
      this.parse,
      { ...DEFAULT_CONTROLS },
      () => ({ ...value }),
    );
    this.copy = saved;
    return saved;
  }
}
