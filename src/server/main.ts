// Start-up (W6, extending U1 W1): config -> app data folder (checked before it is created)
// -> section files -> start-up read without network -> bind 127.0.0.1 -> post-startup read
// with Git sync (only when Git hosting sources are active) -> automatic re-reads.
// The first snapshot is complete before the server accepts requests (BR4.5).
// Run directly with `npm run serve` (dist/server/main.js) or `npm run dev` (this file).
import { realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { FastifyInstance } from 'fastify';
import type { Logger } from 'pino';
import {
  createBriefingCacheStore,
  createReadCacheStore,
  openAppSettings,
  prepareDataDir,
  resolveDataDir,
  secretValues,
  type AppSettings,
} from './app-settings/index.ts';
import { BIND_HOST, loadConfig, portInUseMessage, type AppConfig } from './config.ts';
import { createApp } from './http/app.ts';
import { createLogger } from './log.ts';
import type { ReadOptions, SourceInput } from './record-reader/index.ts';
import { errorLine } from './reread/log-events.ts';
import { RereadManager } from './reread/manager.ts';
import type { Snapshot } from './snapshot/index.ts';
import { createGitSync } from './source-registry/git/sync.ts';
import { APP_ROOT, listDemoSources } from './u1-walking-skeleton/demo-sources.ts';
import { u1Routes } from './u1-walking-skeleton/routes.ts';
import { u2Routes } from './u2-ingestion/routes.ts';
import type { DirectoryQuery } from './u3-hierarchy-people/directory.ts';
import { intentProgressRows } from './u3-hierarchy-people/directory/progress.ts';
import { createU3 } from './u3-hierarchy-people/register.ts';
import { createU4 } from './u4-decisions-time/register.ts';
import { createU5 } from './u5-cost/register.ts';
import { createU6 } from './u6-governance/register.ts';
import { loadAnomalyAsOf, loadBriefingSamples, loadReportPeriod } from './u7-demo/index.ts';
import { createU7 } from './u7-demo/register.ts';
import { createU8 } from './u8-reports-analytics/register.ts';
import { createU9 } from './u9-traceability/register.ts';
import { BaselineStore, ValueInsights } from './u10-value-insights/index.ts';
import { u10Routes } from './u10-value-insights/routes.ts';
import {
  AnomalyService,
  anomalyRoutes,
  BriefingControlsStore,
  BriefingService,
  BriefingSettingsStore,
  briefingRoutes,
  briefingSettingsRoutes,
  createFakeBriefingPort,
  createRealBriefingPort,
  FAKE_MODEL_CONFIG,
  guardPeopleDoor,
  UsageLedger,
  type BedrockClientLoader,
} from './u11-briefing/index.ts';

/**
 * U35 (BR355.2 (3), security-design.md SD-7): the token values a briefing setting must never hold,
 * gathered once at start-up - the registered sources' token variables and every AIDLC_ATLAS_*
 * value (secretValues), plus the AWS secret key, session token and Bedrock API key values. They
 * are compared only; never stored, logged or answered.
 */
export function briefingSecretValues(
  tokenEnvVars: readonly (string | null)[],
  env: NodeJS.ProcessEnv,
): string[] {
  const aws = ['AWS_SECRET_ACCESS_KEY', 'AWS_SESSION_TOKEN', 'AWS_BEARER_TOKEN_BEDROCK']
    .map((name) => env[name])
    .filter((value): value is string => typeof value === 'string' && value !== '');
  return [...secretValues(tokenEnvVars, env), ...aws];
}

export interface StartOptions {
  readonly env: NodeJS.ProcessEnv;
  readonly logger: Logger;
  readonly appRoot?: string;
  /** Overrides the demo source list (tests). */
  readonly sources?: readonly SourceInput[];
  readonly readOptions?: Omit<ReadOptions, 'logger' | 'state' | 'signal'>;
  /** U8 (NFR8.8): the server's time zone (tests); default this computer's. */
  readonly timeZone?: string;
  /** U35: the loader of the real Bedrock client (tests count it); default its import(). */
  readonly loadBedrockClient?: BedrockClientLoader;
}

export interface RunningServer {
  readonly app: FastifyInstance;
  readonly config: AppConfig;
  /** The snapshot of the start-up read. */
  readonly snapshot: Snapshot;
  readonly manager: RereadManager;
  readonly settings: AppSettings;
  /** U3: the C11 door for later units. */
  readonly directory: DirectoryQuery;
  readonly dataDir: string;
  readonly url: string;
  close(): Promise<void>;
}

export type StartResult =
  | { readonly ok: true; readonly server: RunningServer }
  | { readonly ok: false; readonly exitCode: 1 };

/**
 * NFR6.3: one line per source, a totals line, then the address. U15 (NFR6.155, NFR2.157): the
 * totals line also counts plugin folders and their plugins; no names, paths or messages.
 */
export function logReadSummary(logger: Logger, snapshot: Snapshot, totalMs: number): void {
  const pluginFolders = snapshot.pluginFolders ?? [];
  const plugins = pluginFolders.reduce((n, f) => n + f.plugins.length, 0);
  for (const s of snapshot.sources) {
    const tail =
      s.status === 'ok'
        ? `spaces=${s.spaceCount} intents=${s.intentCount}`
        : `reason=${s.failureReason ?? 'unknown'}`;
    logger.info(
      { sourceId: s.sourceId, status: s.status, ms: s.durationMs },
      `source=${s.sourceId} status=${s.status} ${tail} ms=${s.durationMs}`,
    );
  }
  logger.info(
    {
      workspaces: snapshot.workspaceCount,
      spaces: snapshot.spaces.length,
      intents: snapshot.intents.length,
      issues: snapshot.issues.length,
      ms: totalMs,
      pluginFolders: pluginFolders.length,
      plugins,
    },
    `workspaces=${snapshot.workspaceCount} spaces=${snapshot.spaces.length} ` +
      `intents=${snapshot.intents.length} issues=${snapshot.issues.length} ms=${totalMs} ` +
      `pluginFolders=${pluginFolders.length} plugins=${plugins}`,
  );
}

/** W6 steps 1-2: the app data folder and its section files; null when start-up must stop. */
async function openData(env: NodeJS.ProcessEnv, appRoot: string, logger: Logger) {
  const resolved = resolveDataDir({ env, platform: process.platform, home: homedir() });
  const prepared = resolved.ok ? await prepareDataDir(resolved.path, appRoot, logger) : resolved;
  if (!prepared.ok) {
    logger.error(prepared.message);
    return null;
  }
  const settings = await openAppSettings({ dataDir: prepared.path, logger, env });
  return { dataDir: prepared.path, settings };
}

export async function startServer(options: StartOptions): Promise<StartResult> {
  const { logger } = options;
  const appRoot = options.appRoot ?? APP_ROOT;
  const started = performance.now();
  const loaded = loadConfig(options.env, appRoot);
  if (!loaded.ok) {
    logger.error(loaded.message);
    return { ok: false, exitCode: 1 };
  }
  const { config } = loaded;
  const data = await openData(options.env, appRoot, logger);
  if (data === null) return { ok: false, exitCode: 1 };
  const { dataDir, settings } = data;
  const git = createGitSync({ dataDir, logger, env: options.env, maxBytes: config.gitMaxBytes });
  await git.cleanupTemp();
  const manager = new RereadManager({
    settings,
    demoSources: async () =>
      options.sources ?? (await listDemoSources(appRoot, { includeSelf: config.includeSelf })),
    git,
    logger,
    // U31 (BR315.1): the read cache store; the manager uses it in real mode only.
    readCache: createReadCacheStore({ dataDir, logger }),
    ...(options.readOptions ? { readOptions: options.readOptions } : {}),
  });
  // U31 (BR315.3): in real mode the server opens first, then the read cache is loaded (its data
  // shows at once, marked stale) and the first read runs. Demo mode keeps the earlier order:
  // the first snapshot is complete before the server accepts requests (BR4.5).
  const realStart = settings.getSettings().dataMode === 'real';
  if (!realStart) {
    manager.request('startup');
    await manager.idle();
    logReadSummary(logger, manager.get(), Math.round(performance.now() - started));
  }

  // U8 (NFR8.8, BR61.3): one time zone decided here and given to U4, U5 and U8, so search
  // dates, cost dates and report periods share the same day boundaries.
  const timeZone = options.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const u3 = createU3({ store: manager, settings, appRoot, logger });
  const u4 = createU4({ store: manager, directory: u3.directory, logger, timeZone });
  const u5 = createU5({ store: manager, directory: u3.directory, logger, timeZone });
  const u6 = createU6({
    store: manager,
    settings,
    directory: u3.directory,
    logger,
    env: options.env,
    appRoot,
  });
  // U9 (infrastructure-specification "연결"): trace records are read on first need only; the
  // snapshot watch starts after listen and stops before the app closes.
  const u9 = createU9({
    store: manager,
    directory: u3.directory,
    logger,
    ...(options.readOptions?.fsFor ? { fsFor: options.readOptions.fsFor } : {}),
  });
  // U23 (nfr-design/logical-components.md): U8 is created before the derived value metrics and
  // kept in a variable, because U23 reads the hero's own core-metric function through it (C44).
  // The creation order is unchanged: U8 still comes first.
  const u8 = createU8({
    store: manager,
    decisions: u4.runtime.index,
    cost: u5.ledger,
    governance: u6.governance,
    directory: u3.directory,
    reportPeriod: loadReportPeriod(appRoot, logger),
    timeZone: u5.ledger.timeZone,
    logger,
  });
  const u10 = new ValueInsights({
    store: manager,
    decisions: u4.runtime.index,
    cost: u5.ledger,
    directory: u3.directory,
    core: u8.hero,
    trace: u9.index,
    baseline: new BaselineStore({ settings, logger }),
    logger,
  });
  // U32 (nfr-design/logical-components.md LC9, reliability-design.md section 4): the anomaly
  // service after U23, over the same doors. The sample reference instant is read by U7 and
  // passed as a Promise, not awaited here (the reportPeriod way); u11-briefing never imports U7.
  const sampleAsOf = loadAnomalyAsOf(appRoot, logger);
  const anomalies = new AnomalyService({
    store: manager,
    directory: u3.directory,
    decisions: u4.runtime.index,
    cost: u5.ledger,
    trace: u9.index,
    sampleAsOf,
    logger,
  });
  // U33 (nfr-design/logical-components.md LC13, security-design.md SC-7): the briefing service
  // after the anomaly service, over the same doors (U6 and U10 as plain objects, the U3 progress
  // rows as a pure function). The test-only fake switch is read here once; it turns briefings on
  // in sample mode only, with the fake port and the fake model settings. Without it briefings are
  // off everywhere in U33 (U35 and U36 add the real client and the switch on the screen).
  // U35 (BR352.1, BR352.3; logical-components.md LC-11): the settings store reads its section
  // once, and the real port loads bedrock-client.ts with import() on its first call only. Both go
  // to the service for real mode.
  // U36 (BR361.4, BR368.8; logical-components.md LC-12): the controls store (switch, count limit,
  // consent) and the count ledger read their sections once; U7 reads the sample file text; the
  // test-only switch is read here once and passed as a flag - briefingModeOf decides per request
  // (sample mode: the fixed samples; the switch with sample data: the controls over the fake
  // port; real data: the controls over the real port, the switch ignored).
  const briefingSecrets = briefingSecretValues(
    settings.listSources().map((s) => s.tokenEnvVar),
    options.env,
  );
  const briefingSettings = await BriefingSettingsStore.open(settings, briefingSecrets);
  const briefingControls = await BriefingControlsStore.open(settings, briefingSecrets);
  const briefingLedger = await UsageLedger.open(settings, { now: () => Date.now(), logger });
  const fakeFlag = options.env.ATLAS_E2E_FAKE_BRIEFING === '1';
  const briefings = new BriefingService({
    store: manager,
    doors: {
      directory: u3.directory,
      decisions: u4.runtime.index,
      progress: intentProgressRows,
      cost: u5.ledger,
      governance: u6.governance,
      trace: u9.index,
      value: { insights: (intentKey) => u10.insights(intentKey) },
      anomalies,
      // U34 (BR346.1, NFR2.347; logical-components.md LC8): the U3 people cache (snapshot +
      // mapping version slot) in the structural people shape, behind the closed-failure guard.
      // The U3 arrays pass as they are (no copy); u11-briefing never imports a U3 file.
      people: guardPeopleDoor(async () => {
        const state = await u3.runtime.cache.people();
        return {
          snapshotId: state.snapshot.snapshotId,
          mappingVersion: state.mapping.version,
          people: state.people.people,
          clones: state.people.attributions,
        };
      }),
    },
    sampleAsOf,
    port: createFakeBriefingPort(),
    model: FAKE_MODEL_CONFIG,
    real: {
      port: createRealBriefingPort(
        options.loadBedrockClient ?? (() => import('./u11-briefing/briefing/bedrock-client.ts')),
      ),
      settings: briefingSettings,
    },
    controls: {
      fakeFlag,
      store: briefingControls,
      ledger: briefingLedger,
      samples: loadBriefingSamples(appRoot),
    },
    disk: createBriefingCacheStore({ dataDir, logger }),
    logger,
  });
  const app = await createApp({
    port: config.port,
    logger,
    devMode: config.devMode,
    webRoot: join(appRoot, 'dist', 'web'),
    routes: [
      {
        plugin: u1Routes,
        options: { store: manager, appVersion: config.appVersion, serveStatus: false },
      },
      { plugin: u2Routes, options: { manager, settings } },
      u3.routes,
      u4.routes,
      u5.routes,
      u6.routes,
      createU7({ store: manager, decisions: u4.runtime.index, cost: u5.ledger, logger, appRoot })
        .routes,
      u8.routes,
      u9.routes,
      { plugin: u10Routes, options: { insights: u10, logger } },
      { plugin: anomalyRoutes, options: { anomalies } },
      { plugin: briefingRoutes, options: { briefings } },
      {
        plugin: briefingSettingsRoutes,
        options: {
          settings: briefingSettings,
          controls: briefingControls,
          snapshot: () => manager.get(),
          fakeFlag,
          logger,
        },
      },
    ],
  });
  try {
    await app.listen({ host: BIND_HOST, port: config.port });
  } catch (err) {
    manager.close();
    await briefings.close();
    await u9.close();
    const code = (err as { code?: unknown }).code;
    if (code === 'EADDRINUSE') logger.error(portInUseMessage(config.port));
    // U31 (BR318.2): the name, code and kind only.
    else logger.error(errorLine('server-start-failed', err), 'server failed to start');
    await app.close();
    return { ok: false, exitCode: 1 };
  }
  // U33 (reliability-design.md section 5): the briefing cache loads right after listen, before any
  // other await; requests wait for it at most 2 s.
  void briefings.startLoading();
  const url = `http://${BIND_HOST}:${config.port}`;
  logger.info(`AIDLC Atlas: ${url}`);
  if (realStart) {
    await manager.loadCache();
    manager.request('startup');
    await manager.idle();
    logReadSummary(logger, manager.get(), Math.round(performance.now() - started));
  }
  const snapshot = manager.get();
  u9.start();
  // BR11.1: Git hosting sources are synced only after binding, so a silent host never
  // delays start-up (NFR6.10).
  const s = settings.getSettings();
  if (s.dataMode === 'real' && settings.listSources().some((r) => r.kind === 'git-hosting')) {
    setImmediate(() => manager.request('post-startup'));
  }
  return {
    ok: true,
    server: {
      app,
      config,
      snapshot,
      manager,
      settings,
      directory: u3.directory,
      dataDir,
      url,
      close: async () => {
        manager.close();
        await manager.idle();
        await briefings.close();
        await u9.close();
        await app.close();
      },
    },
  };
}

/** Process entry: installs last-resort error handlers and shutdown signals. */
async function runAsProcess(): Promise<void> {
  const logger = createLogger({
    level: process.env.ATLAS_LOG_LEVEL,
    format: process.env.ATLAS_LOG_FORMAT,
    isTTY: Boolean(process.stdout.isTTY),
  });
  // U31 (BR318.1, BR318.2): the last-resort lines keep the name, code and kind only - never
  // the message, String(reason) or the stack, which can hold record text.
  process.on('unhandledRejection', (reason) => {
    logger.error(errorLine('unhandled-rejection', reason), 'unhandled promise rejection');
  });
  process.on('uncaughtException', (err) => {
    logger.error(errorLine('uncaught-exception', err), 'uncaught exception');
    process.exit(1);
  });
  try {
    const result = await startServer({ env: process.env, logger });
    if (!result.ok) {
      process.exitCode = result.exitCode;
      return;
    }
    const shutdown = (): void => {
      void result.server.close().finally(() => process.exit(0));
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  } catch (err) {
    logger.error(errorLine('server-start-failed', err), 'start-up failed');
    process.exitCode = 1;
  }
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(realpathSync(entry)).href) {
  void runAsProcess();
}
