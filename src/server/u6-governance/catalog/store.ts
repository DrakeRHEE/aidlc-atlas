// The plugin catalog sections (BR44.2, BR44.3; reliability-design.md NFR6.48, NFR6.49,
// performance-design.md NFR1.53).
// - One section per data mode: real -> catalog, demo -> catalog-demo (C10). Demo mode shows the
//   repository's demo/plugin-catalog.json until the first demo save, which starts from a copy
//   of it; [Reset to the demo catalog] writes an empty demo section (updatedAt null), so the
//   demo base applies again. Demo changes never reach the real section.
// - A memory mirror per mode (value + updatedAt + version) is filled on first use with a loose
//   parse (only a top level without an `entries` list counts as broken: U2 renames the file and
//   lists it in recovered()); every entry is re-checked and failing ones are left out
//   (droppedEntries). The mirror is replaced only after a successful save.
// - A save writes only the entries that passed, so the entries left out are gone after the
//   next save. GET /catalog reports their count (meta.droppedEntries) before that happens, and
//   the catalog screen warns '읽지 못한 항목 n건은 다음 저장 때 지워집니다'; after a save the
//   count is 0.
// - No lock of its own: U2's updateSection runs read-modify-write one at a time per section, so
//   `change` compares the saved updatedAt with baseUpdatedAt and throws 409 stale-catalog when
//   they differ - nothing is written and the queue goes on (like U3's mapping-store.save).
import { randomBytes } from 'node:crypto';
import type { AppSettings } from '../../app-settings/index.ts';
import {
  NOT_DEMO_MODE,
  type CatalogEntry,
  type CatalogMetaExtra,
  type CatalogView,
  type DataMode,
} from '../../../shared/contracts/index.ts';
import { HttpError } from '../../http/errors.ts';
import { nfkcLower } from '../rules/text.ts';
import { loadDemoCatalog, readEntries, type DemoCatalog } from './demo.ts';
import { catalogIdFrom, checkEntry, toStored, tooMany, type FieldProblem } from './validate.ts';

export const CATALOG_SECTIONS: Readonly<Record<DataMode, string>> = {
  real: 'catalog',
  demo: 'catalog-demo',
};

export type CatalogSettings = Pick<
  AppSettings,
  'readParsedSection' | 'updateSection' | 'getSettings'
>;

/** A catalog section as read (checked entries) or written (saved form of each entry). */
export interface CatalogSection {
  readonly entries: readonly unknown[];
  readonly updatedAt: string | null;
}

interface ParsedSection extends CatalogSection {
  readonly entries: readonly CatalogEntry[];
  readonly dropped: number;
}

const EMPTY_SECTION: CatalogSection = Object.freeze({ entries: [], updatedAt: null });

const isTime = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v));

/**
 * Loose parse (NFR6.49): only a top level whose `entries` is not a list is broken. The checked
 * entries are kept; how many failed is carried as `dropped` (never written back, see save).
 */
export function parseCatalog(raw: Record<string, unknown>): CatalogSection | null {
  const list = raw.entries ?? [];
  if (!Array.isArray(list)) return null;
  const { entries, dropped } = readEntries(list);
  const parsed: ParsedSection = {
    entries,
    updatedAt: isTime(raw.updatedAt) ? raw.updatedAt : null,
    dropped,
  };
  return parsed;
}

const droppedOf = (section: CatalogSection): number =>
  (section as Partial<ParsedSection>).dropped ?? 0;

export interface CatalogMirror {
  readonly mode: DataMode;
  readonly entries: readonly CatalogEntry[];
  /** The section's last save; null when nothing is saved (demo: the demo base). */
  readonly updatedAt: string | null;
  readonly isDemoBase: boolean;
  readonly droppedEntries: number;
  readonly demoBaseBroken: boolean;
  /** Goes up at every successful save of the mode. */
  readonly version: number;
}

export interface CatalogStoreOptions {
  readonly settings: CatalogSettings;
  /** The snapshot store: its dataMode is the mode a save writes to. */
  readonly snapshots: { get(): { readonly dataMode: DataMode } };
  readonly appRoot: string;
  readonly now?: () => Date;
  /** Random bytes for new ids (tests make them collide). */
  readonly random?: (size: number) => Uint8Array;
}

const invalid = (fields: readonly FieldProblem[]): HttpError =>
  new HttpError(400, 'INVALID_INPUT', { fields });
const stale = (): HttpError => new HttpError(409, 'CONFLICT', { reason: 'stale-catalog' });
const notFound = (): HttpError => new HttpError(404, 'NOT_FOUND');

export interface SaveInput {
  /** The request's entry (unchecked). */
  readonly entry: unknown;
  readonly baseUpdatedAt: string | null;
  /** Token values that may not be saved (secretValues of the registered sources). */
  readonly secrets: readonly string[];
}

export class CatalogStore {
  private readonly mirrors = new Map<DataMode, CatalogMirror>();
  private readonly loading = new Map<DataMode, Promise<void>>();
  private demoBase: Promise<DemoCatalog> | null = null;
  private demoValue: DemoCatalog | null = null;
  private readonly options: CatalogStoreOptions;

  constructor(options: CatalogStoreOptions) {
    this.options = options;
  }

  /** Read on first use in demo mode, then kept in memory. */
  private demo(): Promise<DemoCatalog> {
    this.demoBase ??= loadDemoCatalog(this.options.appRoot).then(
      (base) => {
        this.demoValue = base;
        return base;
      },
      (err: unknown) => {
        this.demoBase = null;
        throw err;
      },
    );
    return this.demoBase;
  }

  ensure(mode: DataMode): Promise<void> {
    if (this.mirrors.has(mode)) return Promise.resolve();
    let pending = this.loading.get(mode);
    if (!pending) {
      pending = (async () => {
        const stored = await this.options.settings.readParsedSection(
          CATALOG_SECTIONS[mode],
          parseCatalog,
          EMPTY_SECTION,
        );
        if (mode === 'demo') await this.demo();
        if (!this.mirrors.has(mode)) {
          this.mirrors.set(mode, this.mirrorOf(mode, stored, droppedOf(stored), 0));
        }
      })().finally(() => this.loading.delete(mode));
      this.loading.set(mode, pending);
    }
    return pending;
  }

  peek(mode: DataMode): CatalogMirror | undefined {
    return this.mirrors.get(mode);
  }

  private mirrorOf(
    mode: DataMode,
    section: CatalogSection,
    dropped: number,
    version: number,
  ): CatalogMirror {
    const demo = mode === 'demo' ? this.demoValue : null;
    const isDemoBase = demo !== null && section.updatedAt === null;
    return Object.freeze({
      mode,
      entries: Object.freeze([
        ...((isDemoBase ? demo.entries : section.entries) as readonly CatalogEntry[]),
      ]),
      updatedAt: section.updatedAt,
      isDemoBase,
      droppedEntries: isDemoBase ? demo.dropped : dropped,
      demoBaseBroken: demo?.broken ?? false,
      version,
    });
  }

  /** GET /catalog data and meta extras of a mode (entries by name order are the caller's). */
  async view(mode: DataMode): Promise<{ view: CatalogView; extra: CatalogMetaExtra }> {
    await this.ensure(mode);
    const m = this.mirrors.get(mode)!;
    return {
      view: { entries: m.entries, updatedAt: m.updatedAt, isDemoBase: m.isDemoBase },
      extra: { droppedEntries: m.droppedEntries, demoBaseBroken: m.demoBaseBroken },
    };
  }

  /** The entries a save starts from: in demo mode with nothing saved, the demo base. */
  private startingEntries(mode: DataMode, current: CatalogSection): CatalogEntry[] {
    if (mode === 'demo' && current.updatedAt === null) return [...(this.demoValue?.entries ?? [])];
    return [...(current.entries as readonly CatalogEntry[])];
  }

  private nextUpdatedAt(previous: string | null): string {
    let now = (this.options.now ?? (() => new Date()))();
    if (previous !== null && now.toISOString() <= previous)
      now = new Date(Date.parse(previous) + 1);
    return now.toISOString();
  }

  private newId(existing: readonly CatalogEntry[]): string {
    const random = this.options.random ?? ((size: number) => randomBytes(size));
    const taken = new Set(existing.map((e) => e.catalogId));
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const id = catalogIdFrom(random(12));
      if (!taken.has(id)) return id;
    }
    throw new Error('could not make a new catalog id');
  }

  /** Checks an entry against the given entries (the edited one left out). */
  private check(input: SaveInput, others: readonly CatalogEntry[]) {
    const checked = checkEntry(input.entry, {
      takenNames: new Set(others.map((e) => nfkcLower(e.name))),
      secrets: input.secrets,
    });
    if (!checked.ok) throw invalid(checked.fields);
    return checked.entry;
  }

  /**
   * One serialized save: `apply` gets the entries the save starts from (after the stale check)
   * and returns the next entries; the section and then the mirror are replaced.
   */
  private async save(
    mode: DataMode,
    baseUpdatedAt: string | null,
    apply: (entries: CatalogEntry[], now: string) => CatalogEntry[],
  ): Promise<CatalogEntry[]> {
    await this.ensure(mode);
    let next: CatalogEntry[] = [];
    let saved: CatalogSection;
    try {
      saved = await this.options.settings.updateSection(
        CATALOG_SECTIONS[mode],
        parseCatalog,
        EMPTY_SECTION,
        (current) => {
          if (current.updatedAt !== baseUpdatedAt) throw stale();
          const now = this.nextUpdatedAt(current.updatedAt);
          next = apply(this.startingEntries(mode, current), now);
          return { entries: next.map(toStored), updatedAt: now };
        },
      );
    } catch (err) {
      // NFR2.35 safety net: U2 refused to write a token value the field check did not see
      // (for example one registered meanwhile). No field is named, no value is echoed.
      if ((err as { name?: unknown }).name === 'SecretInSettingsError') {
        throw new HttpError(400, 'INVALID_INPUT', { fields: [{ reason: 'contains-token' }] });
      }
      throw err;
    }
    this.commit(mode, { entries: next, updatedAt: saved.updatedAt });
    return next;
  }

  /** The saved value becomes the mirror and the version goes up in one synchronous step. */
  private commit(mode: DataMode, section: CatalogSection): void {
    const version = (this.mirrors.get(mode)?.version ?? 0) + 1;
    this.mirrors.set(mode, this.mirrorOf(mode, section, 0, version));
  }

  /**
   * BR44.3 step 1, before the write queue: while the saved data mode differs from the
   * snapshot's (a switch is being read) every save answers 409 mode-switching (the same rule as
   * U3's ensureNotSwitching, kept inside U6). Returns the mode to write.
   */
  writeMode(): DataMode {
    const mode = this.options.snapshots.get().dataMode;
    if (this.options.settings.getSettings().dataMode !== mode) {
      throw new HttpError(409, 'CONFLICT', { reason: 'mode-switching' });
    }
    return mode;
  }

  /** POST /catalog (BR44.1, BR44.3). */
  async create(input: SaveInput): Promise<CatalogEntry> {
    const mode = this.writeMode();
    await this.ensure(mode);
    const mirror = this.mirrors.get(mode)!;
    if (tooMany(mirror.entries.length)) throw invalid([{ field: 'entry', reason: 'too-many' }]);
    const entry = this.check(input, mirror.entries);
    const next = await this.save(mode, input.baseUpdatedAt, (entries, now) => {
      if (tooMany(entries.length)) throw invalid([{ field: 'entry', reason: 'too-many' }]);
      this.check(input, entries);
      return [
        ...entries,
        Object.freeze({ catalogId: this.newId(entries), ...entry, updatedAt: now }),
      ];
    });
    return next[next.length - 1]!;
  }

  /** PUT /catalog/{catalogId}. */
  async update(catalogId: string, input: SaveInput): Promise<CatalogEntry> {
    const mode = this.writeMode();
    await this.ensure(mode);
    const mirror = this.mirrors.get(mode)!;
    if (!mirror.entries.some((e) => e.catalogId === catalogId)) throw notFound();
    const entry = this.check(
      input,
      mirror.entries.filter((e) => e.catalogId !== catalogId),
    );
    const next = await this.save(mode, input.baseUpdatedAt, (entries, now) => {
      const index = entries.findIndex((e) => e.catalogId === catalogId);
      if (index < 0) throw notFound();
      this.check(
        input,
        entries.filter((e) => e.catalogId !== catalogId),
      );
      const out = [...entries];
      out[index] = Object.freeze({ catalogId, ...entry, updatedAt: now });
      return out;
    });
    return next.find((e) => e.catalogId === catalogId)!;
  }

  /** DELETE /catalog/{catalogId} (BR44.4: the screen asked first). */
  async remove(catalogId: string, baseUpdatedAt: string | null): Promise<void> {
    const mode = this.writeMode();
    await this.ensure(mode);
    if (!this.mirrors.get(mode)!.entries.some((e) => e.catalogId === catalogId)) throw notFound();
    await this.save(mode, baseUpdatedAt, (entries) => {
      if (!entries.some((e) => e.catalogId === catalogId)) throw notFound();
      return entries.filter((e) => e.catalogId !== catalogId);
    });
  }

  /** DELETE /catalog?scope=demo-section: the demo base applies again (demo mode only). */
  async resetDemo(): Promise<void> {
    if (this.writeMode() !== 'demo') {
      throw new HttpError(400, 'INVALID_INPUT', { reason: NOT_DEMO_MODE });
    }
    await this.ensure('demo');
    await this.options.settings.updateSection(
      CATALOG_SECTIONS.demo,
      parseCatalog,
      EMPTY_SECTION,
      () => EMPTY_SECTION,
    );
    this.commit('demo', EMPTY_SECTION);
  }
}
