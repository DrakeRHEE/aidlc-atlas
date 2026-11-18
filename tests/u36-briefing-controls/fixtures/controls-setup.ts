// U36 test setups (unit-test-instructions.md "가짜와 주입"): memory section stores whose writes a
// test can hold or fail (the ledger and settings write paths), a controls copy a test can change,
// the briefing service over the U33 test doors with the U36 controls - simulated (sample data +
// the test-only switch, the U33 test port) or real (the U35 scripted real port) - and a real
// server on the demo records for the sample and simulation tests. Every value is made up; every
// request goes to the loopback.
import type { DataMode } from '../../../src/shared/contracts/index.ts';
import { startServer, type RunningServer } from '../../../src/server/main.ts';
import {
  DEFAULT_CONTROLS,
  type BriefingControlsValue,
  type ConsentRecord,
} from '../../../src/server/u11-briefing/briefing/consent-rules.ts';
import { FACT_PACK_SCHEMA_VERSION } from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import {
  FAKE_MODEL_CONFIG,
  type BriefingModelConfig,
  type BriefingModelPort,
} from '../../../src/server/u11-briefing/briefing/port.ts';
import { BriefingService } from '../../../src/server/u11-briefing/briefing/service.ts';
import {
  DEFAULT_BRIEFING_SETTINGS,
  type BriefingSettingsValue,
} from '../../../src/server/u11-briefing/briefing/settings-rules.ts';
import { UsageLedger } from '../../../src/server/u11-briefing/briefing/usage-ledger.ts';
import type { BedrockClientLoader } from '../../../src/server/u11-briefing/index.ts';
import {
  freePort,
  memoryLogger,
  type MemoryLog,
} from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import { mutableStore } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import {
  briefingDoors,
  briefingSnapshot,
  fakeClock,
  SAMPLE_AS_OF,
  testPort,
  type DoorOptions,
  type FakeClock,
  type TestPort,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { realTestPort, type RealScript } from '../../u35-bedrock-client/fixtures/real-setup.ts';

export const OPUS = 'global.anthropic.claude-opus-5-5';
/** A made-up profile name of the tests (never a real profile). */
export const PROFILE = 'atlas-test';

type Parse<T> = (raw: Record<string, unknown>) => T | null;

/** One write of the memory sections: held until released, or failed with the given error. */
export interface WriteGate {
  hold: Promise<void> | null;
  fail: Error | null;
}

/**
 * Memory app-settings sections (the BriefingSettingsSections shape plus recovered()). A raw value
 * that does not parse counts as broken - recovered() lists it and the defaults come back.
 */
export function memorySections(initial: Record<string, Record<string, unknown>> = {}) {
  const raws = new Map<string, Record<string, unknown>>(Object.entries(initial));
  const broken: { section: string }[] = [];
  const gates = new Map<string, WriteGate>();
  const writes: Array<{ name: string; value: unknown }> = [];
  const gateOf = (name: string): WriteGate => {
    let gate = gates.get(name);
    if (gate === undefined) {
      gate = { hold: null, fail: null };
      gates.set(name, gate);
    }
    return gate;
  };
  return {
    raws,
    writes,
    gate: gateOf,
    recovered: () => [...broken],
    async readParsedSection<T extends object>(name: string, parse: Parse<T>, defaults: T) {
      const raw = raws.get(name);
      if (raw === undefined) return defaults;
      const parsed = parse(raw);
      if (parsed === null) {
        broken.push({ section: name });
        raws.delete(name);
        return defaults;
      }
      return parsed;
    },
    async updateSection<T extends object>(
      name: string,
      parse: Parse<T>,
      defaults: T,
      change: (current: T) => T,
    ) {
      const gate = gateOf(name);
      if (gate.hold !== null) await gate.hold;
      const raw = raws.get(name);
      const current = raw === undefined ? defaults : (parse(raw) ?? defaults);
      const next = change(current);
      if (gate.fail !== null) throw gate.fail;
      raws.set(name, { schemaVersion: 1, ...next });
      writes.push({ name, value: next });
      return next;
    },
  };
}

export type MemorySections = ReturnType<typeof memorySections>;

/** A consent of the given recipient at the current pack version. */
export const consentOf = (
  s: BriefingSettingsValue,
  packSchemaVersion = FACT_PACK_SCHEMA_VERSION,
): ConsentRecord => ({
  consentedAt: '2026-11-04T10:00:00.000Z',
  profileName: s.profileName,
  region: s.region,
  modelId: s.modelId,
  packSchemaVersion,
  factKinds: ['intent-status', 'anomaly'],
});

export interface ControlledOptions extends DoorOptions {
  /** simulated: sample data + the switch (default); real: real data (switch ignored). */
  readonly mode?: 'simulated' | 'real';
  readonly fakeFlag?: boolean;
  readonly dataMode?: DataMode;
  /** Merged over "on, limit 20, a valid consent of the settings". */
  readonly controls?: Partial<BriefingControlsValue>;
  readonly settings?: Partial<BriefingSettingsValue>;
  readonly samples?: string | null;
  readonly model?: BriefingModelConfig;
  readonly script?: RealScript[];
  /** The real-mode port in place of the U35 scripted one (the real SDK tests). */
  readonly realPort?: BriefingModelPort;
  readonly port?: TestPort;
  readonly clock?: FakeClock;
  readonly sections?: MemorySections;
  readonly log?: MemoryLog;
}

/** The service with U36 controls over the U33 test doors (no network, no disk). */
export async function controlledSetup(options: ControlledOptions = {}) {
  const mode = options.mode ?? 'simulated';
  const dataMode = options.dataMode ?? (mode === 'real' ? 'real' : 'demo');
  const store = mutableStore(briefingSnapshot({ dataMode }));
  const log = options.log ?? memoryLogger('debug');
  const { doors, calls } = briefingDoors(store, options);
  const port = options.port ?? testPort();
  const real = realTestPort(options.script ?? []);
  const clock = options.clock ?? fakeClock();
  let settings: BriefingSettingsValue = {
    ...DEFAULT_BRIEFING_SETTINGS,
    profileName: PROFILE,
    ...options.settings,
  };
  let controls: BriefingControlsValue = {
    ...DEFAULT_CONTROLS,
    enabled: true,
    consent: consentOf(settings),
    ...options.controls,
  };
  const sections = options.sections ?? memorySections();
  const ledger = await UsageLedger.open(sections, { now: () => clock.now(), logger: log.logger });
  const service = new BriefingService({
    store,
    doors,
    sampleAsOf: Promise.resolve(SAMPLE_AS_OF),
    port,
    model: options.model ?? FAKE_MODEL_CONFIG,
    real: { port: options.realPort ?? real, settings: { current: () => settings } },
    controls: {
      fakeFlag: options.fakeFlag ?? mode === 'simulated',
      store: { current: () => controls },
      ledger,
      samples: Promise.resolve(options.samples ?? null),
    },
    disk: null,
    logger: log.logger,
    clock,
  });
  return {
    store,
    service,
    calls,
    port,
    real,
    ledger,
    sections,
    clock,
    log,
    settings: () => settings,
    controls: () => controls,
    setSettings(change: Partial<BriefingSettingsValue>) {
      settings = { ...settings, ...change };
    },
    setControls(change: Partial<BriefingControlsValue>) {
      controls = { ...controls, ...change };
    },
  };
}

export type ControlledSetup = Awaited<ReturnType<typeof controlledSetup>>;

/** A loader of the real client that counts and never loads it. */
export function countingLoader() {
  const counter = { loads: 0 };
  const load: BedrockClientLoader = async () => {
    counter.loads += 1;
    throw new Error('the client must not load in these tests');
  };
  return { counter, load };
}

export interface DemoServer {
  readonly server: RunningServer;
  readonly base: string;
  readonly origin: string;
  readonly log: MemoryLog;
  readonly loads: { loads: number };
  readonly tmp: TmpDataDir;
  close(): Promise<void>;
}

/** The real server on the demo records (ATLAS_DEMO_SELF=off), its own app data folder. */
export async function demoServer(env: Record<string, string> = {}): Promise<DemoServer> {
  const tmp = makeTmpDataDir('atlas-u36-');
  const port = await freePort();
  const log = memoryLogger('debug');
  const { counter, load } = countingLoader();
  const result = await startServer({
    env: { ...tmp.env, ATLAS_PORT: String(port), ...env },
    logger: log.logger,
    loadBedrockClient: load,
  });
  if (!result.ok) throw new Error('server did not start');
  const origin = `http://127.0.0.1:${port}`;
  return {
    server: result.server,
    base: `${origin}/api/v1`,
    origin,
    log,
    loads: counter,
    tmp,
    close: async () => {
      await result.server.close();
      tmp.cleanup();
    },
  };
}

/** A JSON answer read loosely by the tests (made-up values; every field is checked by them). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the tests read many shapes
type Loose = any;
interface Answer {
  readonly data?: Loose;
  readonly error?: Loose;
}

/** JSON of a loopback request (GET, or PUT / POST with this app's Origin). */
export async function call(
  s: DemoServer,
  path: string,
  init: { method?: 'GET' | 'PUT' | 'POST'; body?: unknown } = {},
): Promise<{ status: number; body: Answer }> {
  const method = init.method ?? 'GET';
  const res = await fetch(`${s.base}${path}`, {
    method,
    headers: method === 'GET' ? {} : { origin: s.origin, 'content-type': 'application/json' },
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  });
  const text = await res.text();
  return { status: res.status, body: text === '' ? {} : JSON.parse(text) };
}

/** BR368.8: switches the simulation on with a consent of what the settings GET shows. */
export async function enableSimulation(s: DemoServer, periodLimit = 200): Promise<void> {
  const view = (await call(s, '/briefings/settings')).body.data;
  const profileName = view.profileName === '' ? 'atlas-e2e-demo' : view.profileName;
  const res = await call(s, '/briefings/settings', {
    method: 'PUT',
    body: {
      profileName,
      enabled: true,
      periodLimit,
      consentAccepted: true,
      consentFor: {
        profileName,
        region: view.region,
        modelId: view.modelId,
        packSchemaVersion: view.packSchemaVersion,
      },
    },
  });
  if (res.status !== 200) throw new Error(`enable failed ${res.status}`);
}

/** The three demo scopes of the fixed samples (Q3 A). */
export const DEMO_SCOPES = [
  { kind: 'space', key: 'github.com/demo-platform/orders/default' },
  { kind: 'space', key: 'github.com/demo-platform/orders/payments' },
  { kind: 'intent', key: 'github.com/demo-platform/orders/default/261015-checkout-redesign' },
] as const;

export const queryOf = (scope: { kind: 'space' | 'intent'; key: string }, lang: 'ko' | 'en') =>
  `${scope.kind === 'space' ? 'spaceKey' : 'intentKey'}=${encodeURIComponent(scope.key)}&lang=${lang}`;
