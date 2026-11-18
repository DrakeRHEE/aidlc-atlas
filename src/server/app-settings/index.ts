// AppSettings (C10, C16): the `settings` and `sources` sections owned by U2, and the generic
// section window (readSection/writeSection) later units use for their own sections.
import {
  DEFAULT_SETTINGS,
  MAX_AUTO_INTERVAL_MINUTES,
  MIN_AUTO_INTERVAL_MINUTES,
  SOURCE_ID_PATTERN,
  TOKEN_ENV_VAR_PATTERN,
  type RegisteredSourceKind,
  type Settings,
} from '../../shared/contracts/index.ts';
import { secretValues } from './secret-guard.ts';
import {
  createSectionStore,
  LARGE_FILES_SECTION,
  parseLargeFiles,
  type LargeFileAllowance,
  type Parse,
  type RecoveredSection,
  type SectionLogger,
  type SectionStore,
  type WriteOps,
} from './sections.ts';

export {
  prepareDataDir,
  resolveDataDir,
  isInsideRepo,
  MESSAGES as DATA_DIR_MESSAGES,
} from './data-dir.ts';
export { redactSecrets, secretValues, SecretInSettingsError } from './secret-guard.ts';
export type { Parse, RecoveredSection, SectionStore, WriteOps } from './sections.ts';
// U31 (BR314.3, BR315): the large file allowances and the read cache store.
export {
  LARGE_FILES_SECTION,
  parseLargeFiles,
  type LargeFileAllowance,
  type LargeFilesSection,
} from './sections.ts';
export {
  createReadCacheStore,
  readCacheFileName,
  READ_CACHE_DIR,
  READ_CACHE_MAX_BYTES,
  type LoadAnswer,
  type ReadCacheStore,
} from './read-cache.ts';
// U33 (BR336.2, SC-5, SC-6): the briefing cache files.
export {
  BRIEFING_FILE_MAX_BYTES,
  BRIEFINGS_DIR,
  createBriefingCacheStore,
  isBriefingCacheName,
  type BriefingCacheStore,
  type BriefingLoadAnswer,
} from './briefing-cache.ts';

/**
 * C10 section owners (contract-summary.md C10): one owner unit per section; a unit never writes
 * another unit's section. U6 added `catalog-demo` (BR44.2), the demo-mode catalog laid over
 * the repository's demo/plugin-catalog.json. U23 added `baseline` and `baseline-demo`
 * (BR213.5): the organization baseline of each data mode, physically separate files.
 */
export const SECTION_OWNERS: Readonly<Record<string, string>> = {
  settings: 'u2-ingestion',
  sources: 'u2-ingestion',
  'org-assignments': 'u3-hierarchy-people',
  'org-assignments-demo': 'u3-hierarchy-people',
  'people-mapping': 'u3-hierarchy-people',
  'people-mapping-demo': 'u3-hierarchy-people',
  catalog: 'u6-governance',
  'catalog-demo': 'u6-governance',
  baseline: 'u10-value-insights',
  'baseline-demo': 'u10-value-insights',
  // U31 (BR314.3): the large files a person allowed to be read.
  [LARGE_FILES_SECTION]: 'u31-read-robustness',
  // U35 (BR355.1, ADR-004): the real-mode briefing profile name, Region and model.
  briefing: 'u35-bedrock-client',
  // U36 (BR361.1, BR366.3; reliability-design.md RD-2): the switch, the count limit and the
  // consent, and the instants of the calls that went out - two new files an earlier app ignores.
  'briefing-controls': 'u36-briefing-controls',
  'briefing-usage': 'u36-briefing-controls',
};

/** The saved part of a registered source (entities.md SourceRegistration). */
export interface SourceRegistration {
  readonly sourceId: string;
  readonly kind: RegisteredSourceKind;
  readonly location: string;
  readonly tokenEnvVar: string | null;
  readonly registeredAt: string;
}

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

/** settings.json: missing fields take defaults; a field of the wrong type makes it broken. */
export function parseSettings(raw: Record<string, unknown>): Settings | null {
  const out: { -readonly [K in keyof Settings]: Settings[K] } = { ...DEFAULT_SETTINGS };
  if (raw.language !== undefined) {
    if (raw.language !== 'ko' && raw.language !== 'en') return null;
    out.language = raw.language;
  }
  if (raw.theme !== undefined) {
    if (raw.theme !== 'light' && raw.theme !== 'dark') return null;
    out.theme = raw.theme;
  }
  if (raw.dataMode !== undefined) {
    if (raw.dataMode !== 'demo' && raw.dataMode !== 'real') return null;
    out.dataMode = raw.dataMode;
  }
  if (raw.autoIntervalMinutes !== undefined) {
    const v = raw.autoIntervalMinutes;
    if (!isInt(v) || v < MIN_AUTO_INTERVAL_MINUTES || v > MAX_AUTO_INTERVAL_MINUTES) return null;
    out.autoIntervalMinutes = v;
  }
  return out;
}

const REGISTERED_KINDS: ReadonlySet<unknown> = new Set<RegisteredSourceKind>([
  'local',
  'git-hosting',
  'plugin-folder',
]);

const isRegisteredKind = (kind: unknown): kind is RegisteredSourceKind =>
  REGISTERED_KINDS.has(kind);

/**
 * One saved registration. U15 (security-design.md section 3): plugin-folder is accepted too;
 * without it one saved plugin folder would make the whole sources section count as broken.
 */
function parseRegistration(value: unknown): SourceRegistration | null {
  if (typeof value !== 'object' || value === null) return null;
  const r = value as Record<string, unknown>;
  if (typeof r.sourceId !== 'string' || !SOURCE_ID_PATTERN.test(r.sourceId)) return null;
  if (!isRegisteredKind(r.kind)) return null;
  if (typeof r.location !== 'string' || r.location === '') return null;
  const token = r.tokenEnvVar ?? null;
  if (token !== null && (typeof token !== 'string' || !TOKEN_ENV_VAR_PATTERN.test(token))) {
    return null;
  }
  return {
    sourceId: r.sourceId,
    kind: r.kind,
    location: r.location,
    tokenEnvVar: token,
    registeredAt: typeof r.registeredAt === 'string' ? r.registeredAt : new Date(0).toISOString(),
  };
}

export function parseSources(
  raw: Record<string, unknown>,
): { sources: SourceRegistration[] } | null {
  if (raw.sources === undefined) return { sources: [] };
  if (!Array.isArray(raw.sources)) return null;
  const sources: SourceRegistration[] = [];
  for (const item of raw.sources) {
    const reg = parseRegistration(item);
    if (reg === null) return null;
    sources.push(reg);
  }
  return { sources };
}

export interface AppSettings {
  readonly dataDir: string;
  getSettings(): Settings;
  /** BR7.1: merges the given fields, saves atomically, returns the saved settings. */
  updateSettings(change: Partial<Settings>): Promise<Settings>;
  listSources(): readonly SourceRegistration[];
  /** Adds a registration; an existing sourceId is returned unchanged (BR8.3). */
  addSource(reg: SourceRegistration): Promise<{ created: boolean; source: SourceRegistration }>;
  /** Removes a registration; false when the id is unknown. */
  removeSource(sourceId: string): Promise<boolean>;
  recovered(): readonly RecoveredSection[];
  /** C10 window for later units' sections. */
  readSection(name: string): Promise<Record<string, unknown> | null>;
  writeSection(name: string, value: object): Promise<void>;
  /**
   * Added for U3 (NFR6.24): validated read of a later unit's section. A broken file is renamed,
   * listed in recovered() and the defaults are returned (= SectionStore.read).
   */
  readParsedSection<T extends object>(name: string, parse: Parse<T>, defaults: T): Promise<T>;
  /**
   * Added for U3 (NFR6.26): read-modify-write inside the section's write queue
   * (= SectionStore.update). When `change` throws nothing is written and the error is returned.
   */
  updateSection<T extends object>(
    name: string,
    parse: Parse<T>,
    defaults: T,
    change: (current: T) => T,
  ): Promise<T>;
  /** U31 (BR314.3): the saved large file allowances. */
  listLargeFiles(): readonly LargeFileAllowance[];
  /** U31: saves one allowance (an earlier one for the same file is replaced). */
  allowLargeFile(allowance: LargeFileAllowance): Promise<void>;
  /** U31 (BR311.3): drops the allowances of a removed source. */
  removeLargeFilesOf(sourceId: string): Promise<void>;
}

export interface OpenOptions {
  readonly dataDir: string;
  readonly logger: SectionLogger;
  readonly env?: NodeJS.ProcessEnv;
  readonly ops?: WriteOps;
}

const OWN_SECTIONS = new Set(['settings', 'sources', LARGE_FILES_SECTION]);

/** Loads both U2 sections (a broken file starts from defaults) and returns the store. */
export async function openAppSettings(options: OpenOptions): Promise<AppSettings> {
  const env = options.env ?? process.env;
  let sources: SourceRegistration[] = [];
  const store: SectionStore = createSectionStore({
    dir: options.dataDir,
    logger: options.logger,
    secrets: () =>
      secretValues(
        sources.map((s) => s.tokenEnvVar),
        env,
      ),
    ...(options.ops ? { ops: options.ops } : {}),
  });
  let settings = await store.read('settings', parseSettings, { ...DEFAULT_SETTINGS });
  sources = (await store.read('sources', parseSources, { sources: [] })).sources;
  // U31: a missing file starts empty and is not created until the first allowance.
  let largeFiles = (await store.read(LARGE_FILES_SECTION, parseLargeFiles, { allowances: [] }))
    .allowances;
  const changeLargeFiles = async (
    change: (current: readonly LargeFileAllowance[]) => readonly LargeFileAllowance[],
  ): Promise<void> => {
    const next = await store.update(
      LARGE_FILES_SECTION,
      parseLargeFiles,
      { allowances: [] },
      (c) => ({
        allowances: change(c.allowances),
      }),
    );
    largeFiles = next.allowances;
  };

  return {
    dataDir: options.dataDir,
    getSettings: () => settings,
    updateSettings: async (change) => {
      settings = await store.update(
        'settings',
        parseSettings,
        { ...DEFAULT_SETTINGS },
        (current) => ({
          ...current,
          ...change,
        }),
      );
      return settings;
    },
    listSources: () => sources,
    addSource: async (reg) => {
      let result = { created: false, source: reg };
      const next = await store.update('sources', parseSources, { sources: [] }, (current) => {
        const existing = current.sources.find((s) => s.sourceId === reg.sourceId);
        if (existing) {
          result = { created: false, source: existing };
          return current;
        }
        result = { created: true, source: reg };
        return { sources: [...current.sources, reg] };
      });
      sources = next.sources;
      return result;
    },
    removeSource: async (sourceId) => {
      let removed = false;
      const next = await store.update('sources', parseSources, { sources: [] }, (current) => {
        removed = current.sources.some((s) => s.sourceId === sourceId);
        return { sources: current.sources.filter((s) => s.sourceId !== sourceId) };
      });
      sources = next.sources;
      return removed;
    },
    recovered: () => store.recovered(),
    readSection: (name) => store.readRaw(name),
    writeSection: (name, value) => {
      if (OWN_SECTIONS.has(name)) throw new Error(`section ${name} is written through AppSettings`);
      return store.write(name, value);
    },
    readParsedSection: async (name, parse, defaults) => {
      if (OWN_SECTIONS.has(name)) throw new Error(`section ${name} is read through AppSettings`);
      return store.read(name, parse, defaults);
    },
    updateSection: async (name, parse, defaults, change) => {
      if (OWN_SECTIONS.has(name)) throw new Error(`section ${name} is written through AppSettings`);
      return store.update(name, parse, defaults, change);
    },
    listLargeFiles: () => largeFiles,
    allowLargeFile: (allowance) =>
      changeLargeFiles((current) => [
        ...current.filter(
          (a) => a.sourceId !== allowance.sourceId || a.relPath !== allowance.relPath,
        ),
        allowance,
      ]),
    removeLargeFilesOf: async (sourceId) => {
      if (!largeFiles.some((a) => a.sourceId === sourceId)) return;
      await changeLargeFiles((current) => current.filter((a) => a.sourceId !== sourceId));
    },
  };
}
