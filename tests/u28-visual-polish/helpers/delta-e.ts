// U28 (NFR3.282, nfr-design/security-design.md section 3): CIE76 colour difference of two
// #rrggbb colours. sRGB (gamma decoded) -> XYZ (D65) -> CIE Lab (reference white D65) ->
// Euclidean distance in Lab. Values are compared unrounded by the tests (>= 10).
// The one place the tests compute delta E; its formula is pinned by external reference values
// in agent-colors.test.ts, never by numbers copied from this helper's own output.

/** sRGB -> XYZ (D65) matrix rows. */
const SRGB_TO_XYZ = [
  [0.4124564, 0.3575761, 0.1804375],
  [0.2126729, 0.7151522, 0.072175],
  [0.0193339, 0.119192, 0.9503041],
] as const;

/** D65 reference white. */
const WHITE = [0.95047, 1.0, 1.08883] as const;
const EPSILON = 216 / 24389;
const KAPPA = 24389 / 27;
const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

export interface Lab {
  readonly l: number;
  readonly a: number;
  readonly b: number;
}

/** sRGB gamma decode of one 0..1 channel. */
function linear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

/** The Lab f() companding function. */
function f(t: number): number {
  return t > EPSILON ? Math.cbrt(t) : (KAPPA * t + 16) / 116;
}

/** '#ff0000' -> Lab under D65. Throws on anything but a 6-digit hex colour. */
export function labOf(hex: string): Lab {
  const match = HEX.exec(hex);
  if (!match) throw new Error(`not a #rrggbb colour: ${hex}`);
  const rgb = [match[1]!, match[2]!, match[3]!].map((h) => linear(parseInt(h, 16) / 255));
  const [x, y, z] = SRGB_TO_XYZ.map(
    (row, i) => (row[0] * rgb[0]! + row[1] * rgb[1]! + row[2] * rgb[2]!) / WHITE[i]!,
  ) as [number, number, number];
  const [fx, fy, fz] = [f(x), f(y), f(z)];
  return { l: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

/** CIE76 delta E between two #rrggbb colours. */
export function deltaE(first: string, second: string): number {
  const p = labOf(first);
  const q = labOf(second);
  return Math.hypot(p.l - q.l, p.a - q.a, p.b - q.b);
}
