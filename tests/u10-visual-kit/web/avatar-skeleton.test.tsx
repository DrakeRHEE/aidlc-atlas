// U10 Avatar and Skeleton default parts (BR82.4, C25): the avatar draws the name's first
// character and is named by the name (dashed and "미확인" when unresolved); the skeleton is
// Cloudscape's spinner with the busy text in a box of the shape.
// U14 (BR104.1, BR103.2) replaced both drawings with the same props: the avatar is a
// decorative circle (its letter in data-initial, drawn by CSS) beside the name text, and an
// unresolved person's circle is "?" whatever the name; the skeleton draws the place bars of
// its shape instead of the spinner. The expectations follow; the number of checks is the same.
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar, Skeleton } from '../../../src/web/app-shell/visual/index.ts';
import { MARKUP, nonVarStyles, renderIn } from './render.tsx';

const circle = (avatar: HTMLElement) => within(avatar).getByTestId('avatar-circle');

describe('Avatar (default part)', () => {
  it("draws the name's first character and is named by the name", () => {
    renderIn(<Avatar name="이수진" unresolved={false} />);
    const avatar = screen.getByText('이수진').closest<HTMLElement>('[data-testid="avatar"]')!;
    expect(circle(avatar).getAttribute('data-initial')).toBe('이');
    expect(avatar.className).not.toContain('unresolved');
  });

  it('is dashed and "미확인" when the person is unresolved, with or without a name', () => {
    const { unmount } = renderIn(<Avatar name={null} unresolved />);
    const avatar = screen.getByText('미확인').closest<HTMLElement>('[data-testid="avatar"]')!;
    expect(avatar.className).toContain('atlas-avatar--unresolved');
    expect(circle(avatar).getAttribute('data-initial')).toBe('?');
    unmount();
    renderIn(<Avatar name="park" unresolved />, 'en');
    expect(
      circle(screen.getByText('Unresolved park').parentElement!).getAttribute('data-initial'),
    ).toBe('?');
  });

  it('keeps a markup name as text and uses var() colours only (NFR2.3)', () => {
    const { container } = renderIn(<Avatar name={MARKUP} unresolved={false} />);
    expect(container.querySelector('img')).toBeNull();
    expect(circle(screen.getByText(MARKUP).parentElement!).getAttribute('data-initial')).toBe('<');
    expect(nonVarStyles(container)).toEqual([]);
  });
});

describe('Skeleton (default part)', () => {
  it('shows the place bars and the busy text in a busy status box', () => {
    const { container } = renderIn(<Skeleton shape="card" busyLabel="불러오는 중" />);
    const box = screen.getByRole('status');
    expect(box.getAttribute('aria-busy')).toBe('true');
    expect(box.textContent).toContain('불러오는 중');
    expect(container.querySelectorAll('[data-testid="skeleton-bar"]')).toHaveLength(3);
  });

  it('sizes the box by its shape', () => {
    const shapes = (['card', 'row', 'chart'] as const).map((shape) => {
      const { unmount } = renderIn(<Skeleton shape={shape} busyLabel="x" />);
      const value = screen.getByTestId('skeleton').className;
      unmount();
      return value;
    });
    expect(shapes).toEqual([
      'atlas-skeleton atlas-skeleton--card',
      'atlas-skeleton atlas-skeleton--row',
      'atlas-skeleton atlas-skeleton--chart',
    ]);
  });
});
