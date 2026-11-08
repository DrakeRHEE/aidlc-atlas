// In-house tool tab (mockups 4.2's sentence over 4.3's, functional-design review M3; BR128.1,
// BR128.4): the hand-kept catalog section (the old "카탈로그" tab: add, edit, delete) and the
// old in-house adoption table under its new selector `u6-internal-status-table`, with the same
// values and wording as before (미적용, 설치됨·꺼짐, 해당 없음, 복제본 다름, the unknown line).
import SpaceBetween from '@cloudscape-design/components/space-between';
import type { PluginsLocation } from '../paths.ts';
import { InternalCatalogSection } from './InternalCatalogSection.tsx';
import { InternalStatusTable } from './InternalStatusTable.tsx';

export function InternalTab({ location }: { location: PluginsLocation }) {
  return (
    <SpaceBetween size="l">
      <InternalCatalogSection />
      <InternalStatusTable location={location} />
    </SpaceBetween>
  );
}
