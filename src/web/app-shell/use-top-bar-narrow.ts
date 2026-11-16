// U39 top-bar width judgement (BR391.1, NFR1.391, NFR6.391; performance-design.md section 3): the
// top bar is narrow below 1024 px. One media list, made on first use and kept for the app's life,
// is read through useSyncExternalStore and its `change` event only, so resizing re-renders the
// two users (the shell's data mode text and the U2 controls) only when the width crosses the
// boundary. Without matchMedia, when it throws, or on an old list without addEventListener, the
// bar stays wide (today's look) and nothing is subscribed. No CSS media query judges the same
// boundary, so the shell and U2 can never disagree.
import { useSyncExternalStore } from 'react';

export const TOP_BAR_NARROW_QUERY = '(max-width: 1023.98px)';

/** undefined: not asked yet; null: no usable matchMedia (the wide fallback). */
let mediaList: MediaQueryList | null | undefined;

function list(): MediaQueryList | null {
  if (mediaList !== undefined) return mediaList;
  try {
    mediaList =
      typeof window.matchMedia === 'function' ? window.matchMedia(TOP_BAR_NARROW_QUERY) : null;
  } catch {
    mediaList = null;
  }
  return mediaList;
}

function subscribe(onChange: () => void): () => void {
  const media = list();
  if (media === null || typeof media.addEventListener !== 'function') return () => undefined;
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

const getSnapshot = (): boolean => list()?.matches === true;
const getServerSnapshot = (): boolean => false;

/** True while the window is narrower than 1024 px (the narrow top bar). */
export function useTopBarNarrow(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Tests only: forget the media list so the next use asks matchMedia again. */
export function resetTopBarNarrowForTests(): void {
  mediaList = undefined;
}
