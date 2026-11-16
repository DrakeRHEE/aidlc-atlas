// U41 (BR417.1, NFR3.414; nfr-design/security-design.md section 2): the letter colour inside a
// decision mark and a cluster circle, per theme and lane colour. The size stays (requester FD Q3
// A); only the colour follows the lane: of the two fixed drawing tokens - the white mark outline
// and the dark letter of an automatic mark - the one with the larger contrast on that lane
// colour (both modes keep 4.5:1, the contrast test re-measures it). Index 0-7 is a person lane
// colour, 8 the automatic grey every other lane uses. In the lazy decision-graph chunk, so no
// new token reaches the entry (requester NFR requirements Q1 A).
import type { ThemeName } from '../../app-shell/shell-context.tsx';

/** 'outline' = var(--atlas-g-mark-outline) (white), 'ink' = var(--atlas-g-mark-text-on-auto). */
export type MarkTextTone = 'outline' | 'ink';

export const MARK_TEXT_TONE: Readonly<Record<ThemeName, readonly MarkTextTone[]>> = {
  light: [
    'outline',
    'outline',
    'outline',
    'outline',
    'ink',
    'outline',
    'outline',
    'outline',
    'ink',
  ],
  dark: ['ink', 'ink', 'ink', 'ink', 'outline', 'ink', 'ink', 'ink', 'ink'],
};

/** The auto grey's place in MARK_TEXT_TONE. */
export const AUTO_LANE_TONE = 8;

const TONE_VAR: Readonly<Record<MarkTextTone, string>> = {
  outline: 'var(--atlas-g-mark-outline)',
  ink: 'var(--atlas-g-mark-text-on-auto)',
};

/** The letter fill on a mark of lane colour `colorIndex` (null or out of range: the grey). */
export function markTextFill(theme: ThemeName, colorIndex: number | null | undefined): string {
  const tones = MARK_TEXT_TONE[theme];
  const index =
    colorIndex !== null &&
    colorIndex !== undefined &&
    colorIndex >= 0 &&
    colorIndex < AUTO_LANE_TONE
      ? colorIndex
      : AUTO_LANE_TONE;
  return TONE_VAR[tones[index] ?? 'ink'];
}
