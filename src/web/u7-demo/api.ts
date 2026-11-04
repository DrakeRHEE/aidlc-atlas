// C8 request of the U7 screens: the featured targets of the current snapshot (keys only).
import type { Envelope, FeaturedTargets } from '../../shared/contracts/index.ts';
import { apiGet } from '../api/client.ts';

export const fetchFeatured = (): Promise<Envelope<FeaturedTargets>> =>
  apiGet<FeaturedTargets>('/demo/featured');
