// U2 API routes (C1 /status, C3 /reload, /sources, /settings; BR7.1, BR7.2, BR8.1-BR8.4,
// BR11.2, NFR1.15, NFR2.11, NFR6.18). The U1 Origin hook guards every state-changing route.
// Saving only validates and writes the section file; the follow-up re-read is scheduled
// after the response (NFR1.15). Responses carry token variable names, never their values.
import type { FastifyPluginAsync } from 'fastify';
import {
  MAX_AUTO_INTERVAL_MINUTES,
  MAX_LOCATION_LENGTH,
  MIN_AUTO_INTERVAL_MINUTES,
  SOURCE_ID_PATTERN,
  type Envelope,
  type Meta,
  type ReadStatus,
  type RegisteredSourceKind,
  type Settings,
  type Source,
} from '../../shared/contracts/index.ts';
import type { AppSettings, SourceRegistration } from '../app-settings/index.ts';
import { HttpError } from '../http/errors.ts';
import type { RereadManager } from '../reread/manager.ts';
import type { Snapshot } from '../snapshot/index.ts';
import { validateRegistration } from '../source-registry/register.ts';
import {
  DEMO_PLUGINS_LOCATION,
  DEMO_PLUGINS_SOURCE_ID,
} from '../u1-walking-skeleton/demo-sources.ts';

export interface U2RouteOptions {
  readonly manager: RereadManager;
  readonly settings: AppSettings;
  /** Runs work after the response is sent (tests make it synchronous). */
  readonly afterResponse?: (task: () => void) => void;
}

/** GET /settings data: C3 Settings plus the sections recovered at start-up (BR6.4, added by U2). */
export interface SettingsView extends Settings {
  readonly recoveredSections: readonly string[];
}

function metaOf(snapshot: Snapshot): Meta {
  return {
    dataMode: snapshot.dataMode,
    snapshotId: snapshot.snapshotId,
    readAt: snapshot.readAt,
    partial: snapshot.failedSources.length > 0,
    failedSources: snapshot.failedSources,
  };
}

/**
 * U15 (BR113.2): the read-only sample plugin folder row of demo mode, from the latest read of
 * demo:plugins in the current snapshot. Its location is the fixed relative text demo/plugins
 * (the app root's absolute path is never shown) and registeredAt is that read's start time.
 */
function samplePluginRow(snapshot: Snapshot): Source | null {
  if (snapshot.dataMode !== 'demo') return null;
  const read = snapshot.sources.find((s) => s.sourceId === DEMO_PLUGINS_SOURCE_ID);
  if (!read) return null;
  return {
    sourceId: DEMO_PLUGINS_SOURCE_ID,
    kind: 'plugin-folder',
    location: DEMO_PLUGINS_LOCATION,
    tokenEnvVar: null,
    projectKey: null,
    role: null,
    status: read.status,
    failureReason: read.failureReason,
    failureMessage: null,
    lastReadAt: read.status === 'ok' ? snapshot.readAt : null,
    registeredAt: snapshot.readStartedAt,
    sample: true,
  };
}

const registerBody = {
  type: 'object',
  required: ['kind', 'location'],
  properties: {
    kind: { type: 'string', enum: ['local', 'git-hosting', 'plugin-folder'] },
    location: { type: 'string', minLength: 1, maxLength: MAX_LOCATION_LENGTH + 1 },
    tokenEnvVar: { type: 'string', maxLength: 200 },
  },
} as const;

const settingsBody = {
  type: 'object',
  properties: {
    language: { type: 'string', enum: ['ko', 'en'] },
    theme: { type: 'string', enum: ['light', 'dark'] },
    dataMode: { type: 'string', enum: ['demo', 'real'] },
    autoIntervalMinutes: {
      type: 'integer',
      minimum: MIN_AUTO_INTERVAL_MINUTES,
      maximum: MAX_AUTO_INTERVAL_MINUTES,
    },
  },
} as const;

const SETTING_KEYS = ['language', 'theme', 'dataMode', 'autoIntervalMinutes'] as const;

export const u2Routes: FastifyPluginAsync<U2RouteOptions> = async (app, options) => {
  const { manager, settings } = options;
  const later = options.afterResponse ?? ((task: () => void) => setImmediate(task));

  const toSource = (reg: SourceRegistration): Source => {
    const state = manager.sourceState(reg.sourceId);
    return {
      sourceId: reg.sourceId,
      kind: reg.kind,
      location: reg.location,
      tokenEnvVar: reg.tokenEnvVar,
      projectKey: state.projectKey,
      role: state.role,
      status: state.status,
      failureReason: state.failureReason,
      failureMessage: state.failureMessage,
      lastReadAt: state.lastReadAt,
      registeredAt: reg.registeredAt,
    };
  };

  app.get('/status', async (): Promise<Envelope<ReadStatus>> => ({
    data: manager.status(),
    meta: metaOf(manager.get()),
  }));

  app.post('/reload', async (_req, reply) => {
    if (manager.request('button') === 'busy') throw new HttpError(409, 'READ_IN_PROGRESS');
    return reply.code(202).send({ data: { accepted: true }, meta: metaOf(manager.get()) });
  });

  app.get('/sources', async (): Promise<Envelope<Source[]>> => {
    const snapshot = manager.get();
    const sample = samplePluginRow(snapshot);
    return {
      data: [...settings.listSources().map(toSource), ...(sample ? [sample] : [])],
      meta: metaOf(snapshot),
    };
  });

  app.post<{ Body: { kind: RegisteredSourceKind; location: string; tokenEnvVar?: string } }>(
    '/sources',
    { schema: { body: registerBody } },
    async (req, reply) => {
      const checked = await validateRegistration(req.body);
      if (!checked.ok) {
        throw new HttpError(400, 'INVALID_INPUT', {
          reason: checked.reason,
          fields: checked.fields,
        });
      }
      let added;
      try {
        added = await settings.addSource({
          ...checked.registration,
          registeredAt: new Date().toISOString(),
        });
      } catch (err) {
        if ((err as { name?: unknown }).name === 'SecretInSettingsError') {
          throw new HttpError(400, 'INVALID_INPUT', {
            fields: [{ field: 'location', reason: 'contains-token' }],
          });
        }
        throw err;
      }
      if (added.created) later(() => manager.request('sources-change'));
      return reply
        .code(added.created ? 201 : 200)
        .send({ data: toSource(added.source), meta: metaOf(manager.get()) });
    },
  );

  app.delete<{ Params: { sourceId: string } }>('/sources/:sourceId', async (req, reply) => {
    const { sourceId } = req.params;
    if (!SOURCE_ID_PATTERN.test(sourceId) || !(await settings.removeSource(sourceId))) {
      throw new HttpError(404, 'NOT_FOUND');
    }
    later(() => manager.sourceRemoved(sourceId));
    return reply.code(204).send();
  });

  const settingsView = (): SettingsView => ({
    ...settings.getSettings(),
    recoveredSections: settings.recovered().map((r) => r.section),
  });

  app.get('/settings', async (): Promise<Envelope<SettingsView>> => ({
    data: settingsView(),
    meta: metaOf(manager.get()),
  }));

  app.put<{ Body: Partial<Settings> }>(
    '/settings',
    { schema: { body: settingsBody } },
    async (req) => {
      const change: Partial<Record<(typeof SETTING_KEYS)[number], unknown>> = {};
      for (const key of SETTING_KEYS) if (req.body[key] !== undefined) change[key] = req.body[key];
      const before = settings.getSettings();
      const after = await settings.updateSettings(change as Partial<Settings>);
      later(() => manager.settingsChanged(before, after));
      return { data: settingsView(), meta: metaOf(manager.get()) };
    },
  );
};
