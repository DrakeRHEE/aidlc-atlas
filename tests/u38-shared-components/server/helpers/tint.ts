// U38 test helper (BR385.1, security-design.md section 2, S4): the tinted badge background - the
// graphic colour mixed at 14% into the container background in sRGB, rounded per channel:
// round(bg + 0.14 x (graphic - bg)). theme-values.ts holds the precomputed hex values; the tint
// test checks every one against this calculation, so a changed graphic colour cannot leave a
// stale tint behind.

const channels = (hex: string): [number, number, number] => {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) throw new Error(`not a #rrggbb colour: ${hex}`);
  return [parseInt(match[1]!, 16), parseInt(match[2]!, 16), parseInt(match[3]!, 16)];
};

/** The tint of `graphic` on `background` at `share` (default 14%). */
export function tintOf(background: string, graphic: string, share = 0.14): string {
  const bg = channels(background);
  const g = channels(graphic);
  return `#${bg
    .map((b, i) => Math.round(b + share * (g[i]! - b)))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

/** A measured contrast floored to two decimals - the locked minimum of a pair (never raised). */
export const floor2 = (ratio: number): number => Math.floor(ratio * 100) / 100;
