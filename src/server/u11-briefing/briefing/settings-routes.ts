// U35 settings routes (C53 GET and PUT /api/v1/briefings/settings; functional-design rules.md
// BR355.1-BR355.3, functional-spec.md section 3.1; nfr-design security-design.md SD-7;
// logical-components.md LC-9). Under the shared HTTP boundary: its Host and Origin checks (a PUT
// without this app's Origin is 403 before any route), its security headers, its body limit and
// the C1 error shape. What these routes do themselves:
//   - `cache-control: no-store` on every answer (the plugin's onSend hook);
//   - sample mode has no settings: GET answers `{ sampleMode: true }`, PUT is 409 sample-mode;
//   - PUT: the sent fields over the saved ones (settings-store.ts, settings-rules.ts); a refusal
//     is 400 INVALID_INPUT with details.fields[] of field names and reasons only - never the
//     value that was sent; a success answers the GET shape. Saving never starts a call: real
//     briefings stay off until U36 (BR352.3).
import type { FastifyPluginAsync } from 'fastify';
import type { BriefingSettingsView } from '../../../shared/contracts/index.ts';
import { HttpError } from '../../http/errors.ts';
import { metaOf, type Snapshot } from '../../snapshot/index.ts';
import type { BriefingSettingsStore } from './settings-store.ts';

export interface BriefingSettingsRouteOptions {
  readonly settings: BriefingSettingsStore;
  /** The current snapshot: its data mode decides sample mode, its meta goes into the answer. */
  readonly snapshot: () => Snapshot;
}

export const BRIEFING_SETTINGS_PATH = '/briefings/settings';

function viewOf(options: BriefingSettingsRouteOptions, snapshot: Snapshot): BriefingSettingsView {
  if (snapshot.dataMode === 'demo') return { sampleMode: true };
  return { sampleMode: false, ...options.settings.current() };
}

export const briefingSettingsRoutes: FastifyPluginAsync<BriefingSettingsRouteOptions> = async (
  app,
  options,
) => {
  app.addHook('onSend', async (_req, reply, payload) => {
    reply.header('cache-control', 'no-store');
    return payload;
  });

  app.get(BRIEFING_SETTINGS_PATH, async () => {
    const snapshot = options.snapshot();
    return { data: viewOf(options, snapshot), meta: metaOf(snapshot) };
  });

  app.put(BRIEFING_SETTINGS_PATH, async (req) => {
    if (options.snapshot().dataMode === 'demo') {
      throw new HttpError(409, 'CONFLICT', { reason: 'sample-mode' });
    }
    const result = await options.settings.save(req.body);
    if (!result.ok) {
      const fields = result.body
        ? [{ field: 'body', reason: 'invalid' }]
        : result.fields.map((f) => ({ field: f.field, reason: f.reason }));
      throw new HttpError(400, 'INVALID_INPUT', { fields });
    }
    const snapshot = options.snapshot();
    return { data: viewOf(options, snapshot), meta: metaOf(snapshot) };
  });
};
