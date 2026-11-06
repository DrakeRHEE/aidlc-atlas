// U14 C25 RelativeTime (BR101.2, AC8.2.2, NFR3.51, NFR1.53; added to C25 by U14): "3시간 전" /
// "3 hours ago" from the app's shared minute tick (useNow), with the absolute time in the app
// language and this browser's time zone. A future instant (clock difference) reads "방금";
// no instant reads "—".
//   focusable (default): the <time> takes the focus; focus or the pointer opens a small
//     tooltip with the absolute time (position: fixed under the cell, so table cells and their
//     overflow never clip it, 2 px over the cell so the pointer can move onto it). It is drawn
//     next to the cell rather than on document.body, so it stays inside the page's landmarks
//     (axe "region").
//     It stays while the pointer is on the cell or the tooltip, closes 100 ms after the
//     pointer leaves both, when the focus leaves, or on Esc (the focus stays on the cell),
//     WCAG 1.4.13. The cell points to it with aria-describedby while it is open. A scroll or
//     a window resize closes it (a fixed box would drift away from its cell), and it is moved
//     left when it would run past the right edge of the window.
//   focusable false (inside a button, e.g. the decision feed row header): no focus stop and no
//     tooltip, the absolute time is screen reader text in the same element.
// The absolute time is always in the element as screen reader text too. React text only.
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useNow } from '../now.tsx';
import { useShell } from '../shell-context.tsx';
import { formatDateTime, formatRelative } from './format.ts';
import './visual-kit.css';

export interface RelativeTimeProps {
  readonly instant: string | null;
  /** Default true; false inside another control (no focusable element in a button). */
  readonly focusable?: boolean;
  readonly testid?: string;
}

/** How long the tooltip waits after the pointer left the cell and the tooltip (ms). */
export const TOOLTIP_CLOSE_DELAY_MS = 100;
const OVERLAP_PX = 2;
/** The smallest gap kept between the tooltip and the window's right edge (px). */
const EDGE_GAP_PX = 8;

/** The tooltip's left edge so that a box of `width` stays inside a window of `viewport`. */
export function clampTooltipLeft(left: number, width: number, viewport: number): number {
  return Math.max(EDGE_GAP_PX, Math.min(left, viewport - width - EDGE_GAP_PX));
}

const browserTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** The relative and absolute texts of an instant; null when it is not a time. */
export function relativeTimeTexts(
  instant: string | null,
  now: number,
  lang: 'ko' | 'en',
): { relative: string; absolute: string } | null {
  if (instant === null) return null;
  const ms = Date.parse(instant);
  if (!Number.isFinite(ms)) return null;
  return {
    // A later instant than now (clock difference) reads as "just now".
    relative: formatRelative(Math.min(ms, now), now, lang),
    absolute: formatDateTime(ms, lang, browserTimeZone()),
  };
}

export function RelativeTime(props: RelativeTimeProps) {
  const now = useNow();
  const { lang } = useShell();
  const texts = relativeTimeTexts(props.instant, now, lang);
  if (texts === null) return <span data-testid={props.testid}>—</span>;
  if (props.focusable === false) {
    return (
      <time dateTime={props.instant ?? undefined} data-testid={props.testid}>
        {texts.relative}
        <span className="atlas-visually-hidden"> ({texts.absolute})</span>
      </time>
    );
  }
  return <FocusableTime instant={props.instant ?? ''} texts={texts} testid={props.testid} />;
}

function FocusableTime(props: {
  instant: string;
  texts: { relative: string; absolute: string };
  testid: string | undefined;
}) {
  const tipId = useId();
  const cell = useRef<HTMLTimeElement | null>(null);
  const tip = useRef<HTMLSpanElement | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<CSSProperties>({});

  const cancelClose = (): void => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const show = (): void => {
    cancelClose();
    const rect = cell.current?.getBoundingClientRect();
    if (rect) setPlace({ top: rect.bottom - OVERLAP_PX, left: rect.left });
    setOpen(true);
  };
  const hide = (): void => {
    cancelClose();
    setOpen(false);
  };
  const hideLater = (): void => {
    cancelClose();
    closeTimer.current = setTimeout(hide, TOOLTIP_CLOSE_DELAY_MS);
  };
  // Esc closes the tooltip whether it was opened by the focus or the pointer.
  useEffect(() => {
    if (!open) return undefined;
    const timers = closeTimer;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      if (timers.current !== null) clearTimeout(timers.current);
      timers.current = null;
      setOpen(false);
    };
    // A fixed box would stay put while the page moves under it: close on scroll and resize.
    const onMove = (): void => {
      if (timers.current !== null) clearTimeout(timers.current);
      timers.current = null;
      setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [open]);
  // Keep the opened tooltip inside the window (a cell near the right edge).
  useLayoutEffect(() => {
    if (!open || tip.current === null || typeof place.left !== 'number') return;
    const width = tip.current.getBoundingClientRect().width;
    const left = clampTooltipLeft(place.left, width, window.innerWidth);
    if (left !== place.left) setPlace({ ...place, left });
  }, [open, place]);
  useEffect(() => {
    const timers = closeTimer;
    return () => {
      if (timers.current !== null) clearTimeout(timers.current);
    };
  }, []);

  return (
    <>
      <time
        ref={cell}
        dateTime={props.instant}
        tabIndex={0}
        className="atlas-time"
        aria-describedby={open ? tipId : undefined}
        data-testid={props.testid}
        onFocus={show}
        onBlur={hide}
        onMouseEnter={show}
        onMouseLeave={hideLater}
      >
        {props.texts.relative}
        <span className="atlas-visually-hidden"> ({props.texts.absolute})</span>
      </time>
      {open && (
        <span
          ref={tip}
          id={tipId}
          role="tooltip"
          className="atlas-time__tooltip"
          style={place}
          data-testid="relative-time-tooltip"
          onMouseEnter={cancelClose}
          onMouseLeave={hideLater}
        >
          {props.texts.absolute}
        </span>
      )}
    </>
  );
}
