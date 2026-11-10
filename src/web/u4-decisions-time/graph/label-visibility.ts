// U27 graph stage-label visibility (BR252.1, BR252.2, NFR1.272, NFR6.271): a pure, greedy pass
// over the stage boundaries from left to right. Each label is the whole localised stage name,
// drawn LABEL_OFFSET after its boundary line; its box is estimated from the characters (the app
// font Open Sans ships inside the bundle for Latin text; other scripts are counted one em wide)
// plus LABEL_GAP of slack, so a real font a little wider than the estimate still leaves the
// shown labels apart (FD review R-07). A label whose box reaches the last shown label is
// hidden; the first label is always shown. Linear in the boundary count, no DOM measuring.

export const LABEL_FONT_SIZE = 12;
/** The label text starts this far right of its boundary line (drawing units). */
export const LABEL_OFFSET = 3;
/** Slack added between two shown labels (drawing units). */
export const LABEL_GAP = 8;
/** Estimated advance of one Latin character, in em (Open Sans averages about 0.53). */
const LATIN_EM = 0.6;
/** Estimated advance of any other character (Hangul and CJK are full width). */
const WIDE_EM = 1;

export interface LabelOptions {
  readonly fontSize?: number;
  readonly gap?: number;
}

/** The estimated width of a label text, in drawing units. */
export function labelWidth(name: string, fontSize = LABEL_FONT_SIZE): number {
  let em = 0;
  for (const ch of name) em += ch.charCodeAt(0) < 0x80 ? LATIN_EM : WIDE_EM;
  return em * fontSize;
}

/**
 * Which boundary labels are shown (true) - xs are the boundary positions in drawing order and
 * names the localised stage names of the same boundaries. A missing name counts as empty.
 */
export function labelVisibility(
  xs: readonly number[],
  names: readonly string[],
  options: LabelOptions = {},
): boolean[] {
  const fontSize = options.fontSize ?? LABEL_FONT_SIZE;
  const gap = options.gap ?? LABEL_GAP;
  const shown: boolean[] = [];
  let lastRight = Number.NEGATIVE_INFINITY;
  for (const [i, x] of xs.entries()) {
    const left = x + LABEL_OFFSET;
    const visible = left >= lastRight + gap;
    if (visible) lastRight = left + labelWidth(names[i] ?? '', fontSize);
    shown.push(visible);
  }
  return shown;
}
