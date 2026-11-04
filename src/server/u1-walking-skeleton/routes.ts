// U1 API routes (C1 /health and /status). The C2 base paths U1 registered under the C13
// exception were handed over to U3 (src/server/u3-hierarchy-people/routes.ts, BR24.1), so
// this folder no longer registers any C2 path (NFR11.3). Requests never touch the file system.
import type { FastifyPluginAsync } from 'fastify';
import type { Envelope, Health, Meta, ReadStatus } from '../../shared/contracts/index.ts';
import type { Snapshot, SnapshotStore } from '../snapshot/index.ts';

export interface U1RouteOptions {
  readonly store: SnapshotStore;
  readonly appVersion: string;
  /**
   * U2 takes /status over with the real read status (u2-ingestion/routes.ts). The fixed
   * U1 answer below stays only for apps that register U1 routes alone (default true).
   */
  readonly serveStatus?: boolean;
}

/** U2 adds automatic re-reading; U1 reports the fixed default interval (BR4.4). */
const AUTO_INTERVAL_MINUTES = 5;

function metaOf(snapshot: Snapshot): Meta {
  return {
    dataMode: snapshot.dataMode,
    snapshotId: snapshot.snapshotId,
    readAt: snapshot.readAt,
    partial: snapshot.failedSources.length > 0,
    failedSources: snapshot.failedSources,
  };
}

export const u1Routes: FastifyPluginAsync<U1RouteOptions> = async (app, options) => {
  const { store, appVersion } = options;
  app.get('/health', async (): Promise<Health> => ({ ok: true, appVersion }));

  if (options.serveStatus !== false)
    app.get('/status', async (): Promise<Envelope<ReadStatus>> => {
      const snapshot = store.get();
      return {
        data: {
          state: 'idle',
          lastStartedAt: snapshot.readStartedAt,
          lastSuccessAt: snapshot.readAt,
          lastFailureAt: null,
          autoIntervalMinutes: AUTO_INTERVAL_MINUTES,
          // U1 has no line-level parsing yet: one read issue counts as one line (BR4.4).
          unreadableLines: snapshot.issues.length,
          settingsDataMode: snapshot.dataMode,
        },
        meta: metaOf(snapshot),
      };
    });
};
