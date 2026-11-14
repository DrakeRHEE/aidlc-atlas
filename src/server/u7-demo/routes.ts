// U7 API route (C8 with the U7 additions): GET /demo/featured only (NFR5.9; other methods get
// Fastify's 404). It takes no query values and answers keys only - no names or titles
// (NFR2.40). The shared request log keeps the route template.
import type { FastifyPluginAsync } from 'fastify';
import type { FeaturedTargets, Meta } from '../../shared/contracts/index.ts';
import { metaOf as snapshotMeta, type Snapshot } from '../snapshot/index.ts';
import type { DemoFeatured } from './index.ts';

export interface U7RouteOptions {
  readonly demo: DemoFeatured;
}

/** U31 (BR317.1): the shared meta of the snapshot module. */
function metaOf(snapshot: Snapshot): Meta {
  return snapshotMeta(snapshot);
}

export const u7Routes: FastifyPluginAsync<U7RouteOptions> = async (app, options) => {
  const { demo } = options;
  app.get('/demo/featured', async (): Promise<{ data: FeaturedTargets; meta: Meta }> => {
    const answer = await demo.featured();
    return { data: answer.targets, meta: metaOf(answer.snapshot) };
  });
};
