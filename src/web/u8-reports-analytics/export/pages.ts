// Page plan of the picture exports (NFR1.70, scalability-design.md): the report area is cut
// into A4-landscape-shaped slices of its width, and no single picture may be taller than the
// browser's canvas limit (16,000 px after the pixel ratio). A PNG holds the whole area in one
// picture, so it is possible only when the whole area fits that limit. render.ts draws what
// this plan says; this file is pure so the slicing is tested without a canvas.

/** The tallest canvas drawn in one go (device pixels). */
export const MAX_CANVAS_PX = 16_000;
/** A4 landscape: height / width = 210 / 297. */
export const A4_LANDSCAPE_RATIO = 210 / 297;

export interface PageSlice {
  /** CSS px from the top of the report area. */
  readonly top: number;
  readonly height: number;
}

export interface PagePlan {
  readonly pages: readonly PageSlice[];
  /** CSS px height of a full page slice. */
  readonly pageHeight: number;
  /** The whole area fits one picture (PNG). */
  readonly pngPossible: boolean;
}

export function pageSlices(heightCssPx: number, widthCssPx: number, pixelRatio: number): PagePlan {
  const valid =
    Number.isFinite(heightCssPx) &&
    Number.isFinite(widthCssPx) &&
    Number.isFinite(pixelRatio) &&
    heightCssPx > 0 &&
    widthCssPx > 0 &&
    pixelRatio > 0;
  if (!valid) return { pages: [], pageHeight: 0, pngPossible: false };
  const byShape = Math.floor(widthCssPx * A4_LANDSCAPE_RATIO);
  const byCanvas = Math.floor(MAX_CANVAS_PX / pixelRatio);
  const pageHeight = Math.max(1, Math.min(byShape, byCanvas));
  const pages: PageSlice[] = [];
  for (let top = 0; top < heightCssPx; top += pageHeight) {
    pages.push({ top, height: Math.min(pageHeight, heightCssPx - top) });
  }
  return {
    pages,
    pageHeight,
    pngPossible:
      heightCssPx * pixelRatio <= MAX_CANVAS_PX && widthCssPx * pixelRatio <= MAX_CANVAS_PX,
  };
}
