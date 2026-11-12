// Scene highlight (BR56.2, NFR1.60, logical-components.md boundary rules): find the scene's
// element on the screen the scene went to and draw an orange outline around it.
//   - One look in the next animation frame; if nothing matches yet, a MutationObserver on
//     document.body (childList + subtree, never attributes) looks again at most once per frame.
//   - Found: outline + scroll into view; after 3 s without a match: give up (onMissing).
//   - Cancel (scene changed, panel closed): the observer and timers stop at once and the
//     element's inline `outline` gets its previous value back. Nothing else is changed.

export const HIGHLIGHT_TIMEOUT_MS = 3_000;
/** U37 (BR374.1): the orange of the demo highlight comes from semantic-colors.css. */
export const HIGHLIGHT_OUTLINE = '3px solid var(--atlas-demo-highlight)';

export interface HighlightCallbacks {
  onFound(element: Element): void;
  onMissing(): void;
}

export interface HighlightHandle {
  cancel(): void;
}

type FrameFn = (cb: () => void) => number;
type CancelFrameFn = (id: number) => void;

const frame: FrameFn = (cb) =>
  typeof window.requestAnimationFrame === 'function'
    ? window.requestAnimationFrame(() => cb())
    : window.setTimeout(cb, 16);
const cancelFrame: CancelFrameFn = (id) =>
  typeof window.cancelAnimationFrame === 'function'
    ? window.cancelAnimationFrame(id)
    : window.clearTimeout(id);

/** Draws the outline; returns the function that puts the previous inline value back. */
function outline(element: Element): () => void {
  const style = (element as HTMLElement).style as CSSStyleDeclaration | undefined;
  if (!style) return () => undefined;
  const previous = style.outline;
  style.outline = HIGHLIGHT_OUTLINE;
  const scroll = (element as HTMLElement).scrollIntoView as
    ((options?: ScrollIntoViewOptions) => void) | undefined;
  scroll?.call(element, { block: 'center' });
  return () => {
    style.outline = previous;
  };
}

export function startHighlight(
  selector: string,
  callbacks: HighlightCallbacks,
  timeoutMs: number = HIGHLIGHT_TIMEOUT_MS,
): HighlightHandle {
  let done = false;
  let restore: (() => void) | null = null;
  let frameId: number | null = null;
  let observer: MutationObserver | null = null;

  const stopWatching = (): void => {
    done = true;
    observer?.disconnect();
    observer = null;
    if (frameId !== null) cancelFrame(frameId);
    frameId = null;
    window.clearTimeout(timer);
  };

  const look = (): void => {
    frameId = null;
    if (done) return;
    const found = document.querySelector(selector);
    if (!found) return;
    stopWatching();
    restore = outline(found);
    callbacks.onFound(found);
  };

  const timer = window.setTimeout(() => {
    if (done) return;
    stopWatching();
    callbacks.onMissing();
  }, timeoutMs);

  frameId = frame(() => {
    look();
    if (done) return;
    observer = new MutationObserver(() => {
      // At most one lookup per frame, however many mutations arrive.
      if (frameId === null && !done) frameId = frame(look);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });

  return {
    cancel: () => {
      stopWatching();
      restore?.();
      restore = null;
    },
  };
}
