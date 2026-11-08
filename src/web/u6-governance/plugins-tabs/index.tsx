// The one lazy entry of the plugin-screen tab bodies (NFR10.161, performance-design.md section
// 2): PluginsTabsBoundary's fixed import() loads this module, and the vite group puts this
// whole folder into the named chunk `governance-plugins`. The tab frame, the shared helpers
// (format, messages, api, StatusCell, AdoptionBadge) and GovernanceSlots stay in the entry.
import type { PluginsLocation, PluginsTab } from '../paths.ts';
import { AidlcCatalogTab } from './AidlcCatalogTab.tsx';
import { AidlcStatusTab } from './AidlcStatusTab.tsx';
import { InternalTab } from './InternalTab.tsx';
import { VersionsTab } from './VersionsTab.tsx';

export interface PluginsTabBodyProps {
  readonly tab: PluginsTab;
  readonly location: PluginsLocation;
}

export function PluginsTabBody({ tab, location }: PluginsTabBodyProps) {
  if (tab === 'aidlc') return <AidlcCatalogTab />;
  if (tab === 'status') return <AidlcStatusTab location={location} />;
  if (tab === 'internal') return <InternalTab location={location} />;
  return <VersionsTab />;
}
