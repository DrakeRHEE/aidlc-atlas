// Picture exports (BR63.1, NFR1.66, NFR1.70, NFR2.45). The one file that imports html-to-image
// and jspdf (ESLint); the report screen loads it with import() only, so both libraries stay in
// the lazily loaded `report-export` chunk. The report area is drawn in light mode with the
// system fonts (skipFonts: no font is embedded, nothing is fetched), at pixel ratio 2 on a
// white background:
//   - PNG: the whole area as one canvas (refused when taller than the canvas limit), turned
//     into a Blob with canvas.toBlob - never by fetching a data: URL (connect-src stays 'self');
//   - PDF: the area cut into A4-landscape slices (pages.ts), one canvas per slice, each added
//     to a jsPDF page, then output('blob').
// Any failure rejects without a Blob, so the caller starts no download (NFR6.67).
import { applyMode, Mode } from '@cloudscape-design/global-styles';
import { toCanvas } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { EXPORT_BACKGROUND } from '../../app-shell/visual/theme-values.ts';
import { pageSlices, type PageSlice } from './pages.ts';

export const PIXEL_RATIO = 2;
// U37 (BR374.1, functional-spec.md section 4): the picture needs a real colour value; colour
// values live only in semantic-colors.css and theme-values.ts (this file is in a lazy chunk).
const WHITE = EXPORT_BACKGROUND;
const DARK_CLASS = 'awsui-dark-mode';

/** The area is taller than one PNG may be (the screen says so and offers PDF or CSV). */
export class ExportTooTallError extends Error {
  constructor() {
    super('report area too tall for one picture');
    this.name = 'ExportTooTallError';
  }
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('canvas.toBlob gave no Blob'))),
      'image/png',
    );
  });
}

/** One canvas of [top, top + height) of the area (the clone is moved up by `top`). */
function drawSlice(node: HTMLElement, width: number, slice: PageSlice): Promise<HTMLCanvasElement> {
  return toCanvas(node, {
    skipFonts: true,
    pixelRatio: PIXEL_RATIO,
    backgroundColor: WHITE,
    width,
    height: slice.height,
    style: { transform: `translateY(-${slice.top}px)`, transformOrigin: 'top left' },
  });
}

async function renderPng(node: HTMLElement, width: number, height: number): Promise<Blob> {
  const plan = pageSlices(height, width, PIXEL_RATIO);
  if (!plan.pngPossible) throw new ExportTooTallError();
  const canvas = await toCanvas(node, {
    skipFonts: true,
    pixelRatio: PIXEL_RATIO,
    backgroundColor: WHITE,
    width,
    height,
  });
  return canvasToBlob(canvas);
}

async function renderPdf(node: HTMLElement, width: number, height: number): Promise<Blob> {
  const plan = pageSlices(height, width, PIXEL_RATIO);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4', compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  for (const [i, slice] of plan.pages.entries()) {
    const canvas = await drawSlice(node, width, slice);
    if (i > 0) doc.addPage('a4', 'landscape');
    doc.addImage(canvas, 'PNG', 0, 0, pageWidth, (pageWidth * slice.height) / width);
  }
  return doc.output('blob');
}

/** Draws the report area as a PNG or PDF Blob, in light mode (the page's mode is restored). */
export async function renderReport(node: HTMLElement, format: 'pdf' | 'png'): Promise<Blob> {
  const width = Math.ceil(node.scrollWidth);
  const height = Math.ceil(node.scrollHeight);
  // Remember the page's mode as it was and put exactly that back afterwards.
  const wasDark = document.body.classList.contains(DARK_CLASS);
  applyMode(Mode.Light);
  try {
    return format === 'png'
      ? await renderPng(node, width, height)
      : await renderPdf(node, width, height);
  } finally {
    applyMode(wasDark ? Mode.Dark : Mode.Light);
  }
}
