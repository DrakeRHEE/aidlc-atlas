// U39 top-bar width hook (BR391.1, NFR1.391, NFR6.391; performance-design.md section 3): wide and
// narrow answers of '(max-width: 1023.98px)', a crossing re-renders once, a change inside one
// band re-renders not at all, the wide fallback without matchMedia, when it throws and on an old
// list without addEventListener, and the listener leaves on unmount.
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  resetTopBarNarrowForTests,
  TOP_BAR_NARROW_QUERY,
  useTopBarNarrow,
} from '../../../src/web/app-shell/use-top-bar-narrow.ts';
import { fakeTopBarWidth, type NarrowControl } from './helpers.ts';

let control: NarrowControl | null = null;
const realMatchMedia = window.matchMedia;
afterEach(() => {
  control?.restore();
  control = null;
  window.matchMedia = realMatchMedia;
  resetTopBarNarrowForTests();
});

/** Called on every render of the probe (the render counter). */
const onRender = vi.fn();
function Probe() {
  onRender();
  return <span data-testid="probe">{useTopBarNarrow() ? 'narrow' : 'wide'}</span>;
}
const shown = () => screen.getByTestId('probe').textContent;

describe('U39 useTopBarNarrow (BR391.1)', () => {
  it('answers wide at 1024 px and wider and asks the one narrow query', () => {
    control = fakeTopBarWidth(false);
    render(<Probe />);
    render(<Probe />);
    expect(screen.getAllByTestId('probe').map((el) => el.textContent)).toEqual(['wide', 'wide']);
    // One media list for the app's life, however many users render.
    expect(control.queryCount()).toBe(1);
    expect(TOP_BAR_NARROW_QUERY).toBe('(max-width: 1023.98px)');
  });

  it('answers narrow below 1024 px', () => {
    control = fakeTopBarWidth(true);
    render(<Probe />);
    expect(shown()).toBe('narrow');
  });

  it('re-renders once when the width crosses 1024 px and never inside one band (NFR1.391)', () => {
    control = fakeTopBarWidth(false);
    render(<Probe />);
    onRender.mockClear();
    // Three resizes inside the wide band: the snapshot stays false, no render.
    control.fire();
    control.fire();
    control.fire();
    expect(onRender).toHaveBeenCalledTimes(0);
    control.set(true);
    expect(onRender).toHaveBeenCalledTimes(1);
    expect(shown()).toBe('narrow');
    control.set(false);
    expect(shown()).toBe('wide');
  });

  it('stays wide without matchMedia and when matchMedia throws (NFR6.391)', () => {
    resetTopBarNarrowForTests();
    window.matchMedia = undefined as unknown as typeof window.matchMedia;
    const first = render(<Probe />);
    expect(shown()).toBe('wide');
    first.unmount();
    resetTopBarNarrowForTests();
    window.matchMedia = (() => {
      throw new Error('no media');
    }) as unknown as typeof window.matchMedia;
    render(<Probe />);
    expect(shown()).toBe('wide');
  });

  it('reads an old list without addEventListener once and subscribes to nothing', () => {
    resetTopBarNarrowForTests();
    const addListener = vi.fn();
    window.matchMedia = ((query: string) => ({
      matches: query === TOP_BAR_NARROW_QUERY,
      media: query,
      addListener,
    })) as unknown as typeof window.matchMedia;
    render(<Probe />);
    expect(shown()).toBe('narrow');
    expect(addListener).not.toHaveBeenCalled();
  });

  it('keeps one listener while mounted and removes it on unmount', () => {
    control = fakeTopBarWidth(false);
    const view = render(<Probe />);
    expect(control.listenerCount()).toBe(1);
    view.unmount();
    expect(control.listenerCount()).toBe(0);
  });
});
