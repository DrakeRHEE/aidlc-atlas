// U10 Avatar and Skeleton default parts (BR82.4, C25): the avatar draws the name's first
// character and is named by the name (dashed and "미확인" when unresolved); the skeleton is
// Cloudscape's spinner with the busy text in a box of the shape.
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar, Skeleton } from '../../../src/web/app-shell/visual/index.ts';
import { MARKUP, nonVarStyles, renderIn } from './render.tsx';

describe('Avatar (default part)', () => {
  it("draws the name's first character and is named by the name", () => {
    renderIn(<Avatar name="이수진" unresolved={false} />);
    const avatar = screen.getByRole('img', { name: '이수진' });
    expect(avatar.textContent).toBe('이');
    expect(avatar.className).not.toContain('unresolved');
  });

  it('is dashed and "미확인" when the person is unresolved, with or without a name', () => {
    const { unmount } = renderIn(<Avatar name={null} unresolved />);
    const avatar = screen.getByRole('img', { name: '미확인' });
    expect(avatar.className).toContain('atlas-avatar--unresolved');
    expect(avatar.textContent).toBe('?');
    unmount();
    renderIn(<Avatar name="park" unresolved />, 'en');
    expect(screen.getByRole('img', { name: 'Unresolved park' }).textContent).toBe('P');
  });

  it('keeps a markup name as text and uses var() colours only (NFR2.3)', () => {
    const { container } = renderIn(<Avatar name={MARKUP} unresolved={false} />);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('img', { name: MARKUP }).textContent).toBe('<');
    expect(nonVarStyles(container)).toEqual([]);
  });
});

describe('Skeleton (default part)', () => {
  it('shows the spinner and the busy text in a busy status box', () => {
    const { container } = renderIn(<Skeleton shape="card" busyLabel="불러오는 중" />);
    const box = screen.getByRole('status');
    expect(box.getAttribute('aria-busy')).toBe('true');
    expect(box.textContent).toContain('불러오는 중');
    expect(container.querySelector('[class*="awsui_root"]')).not.toBeNull();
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
