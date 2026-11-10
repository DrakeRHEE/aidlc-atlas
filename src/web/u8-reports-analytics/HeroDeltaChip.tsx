// U25 hero delta chip (BR234.1; performance-design.md section 4; logical-components.md
// HeroDeltaChip): the one Delta of a hero card, checked by hero-chips.ts, drawn as the U22
// DeltaChip without a period label or note (the comparison period is on the hero's period
// line, BR234.6). This file is the lazy boundary's other side: HeroSlot loads it with
// React.lazy, so DeltaChip and delta-format travel in the `delta-chip` chunk, not the entry.
import type { Delta } from '../../shared/contracts/index.ts';
import { DeltaChip } from '../app-shell/visual/DeltaChip.tsx';

export interface HeroDeltaChipProps {
  readonly delta: Delta;
}

export default function HeroDeltaChip({ delta }: HeroDeltaChipProps) {
  return <DeltaChip delta={delta} />;
}
