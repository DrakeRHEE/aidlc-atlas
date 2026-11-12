// U37 emoji -> Cloudscape icons (BR375.3, Q4 A, Q5 A, NFR3.374, AC5.3.2; security-design.md
// SC-3): the deferred / unverified and unit-not-found status badges draw a small aria-hidden
// status icon where the pause / warning emoji was, a caller can give the read-issues badge the
// warning icon, the adoption version difference draws the warning icon, and the texts carry no
// emoji while the read text (the accessible name) stays the words.
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AdoptionBadge, StatusBadge } from '../../../src/web/app-shell/visual/index.ts';
import { U7_MESSAGES } from '../../../src/web/u7-demo/messages.ts';
import { U9_MESSAGES } from '../../../src/web/u9-traceability/messages.ts';
import { renderIn } from '../../u10-visual-kit/web/render.tsx';

const EMOJI = /\p{Extended_Pictographic}/u;
const iconOf = (badge: HTMLElement) => badge.querySelector('[aria-hidden="true"][data-icon]');

describe('U37 status icons instead of emoji (BR375.3)', () => {
  it.each([
    ['trace.deferred', 'status-pending'],
    ['verdict.unverified', 'status-pending'],
    ['trace.unit-not-found', 'status-warning'],
  ] as const)('draws %s with the %s icon, aria-hidden, and the words as text', (meaning, icon) => {
    renderIn(<StatusBadge meaning={meaning} text="" />);
    const badge = screen.getByTestId('status-badge');
    expect(iconOf(badge)?.getAttribute('data-icon')).toBe(icon);
    expect(iconOf(badge)?.querySelector('svg')).not.toBeNull();
    expect(EMOJI.test(badge.textContent ?? '')).toBe(false);
    expect(screen.getByTestId('status-badge-text').textContent).not.toBe('');
  });

  it('gives a glyph meaning no icon, and a caller-given icon to a badge without a glyph', () => {
    const { unmount } = renderIn(
      <StatusBadge meaning="trace.broken" text="x" icon="status-warning" />,
    );
    expect(iconOf(screen.getByTestId('status-badge'))).toBeNull();
    unmount();
    renderIn(<StatusBadge meaning="neutral" text="읽기 문제 3" icon="status-warning" />);
    const badge = screen.getByTestId('status-badge');
    expect(iconOf(badge)?.getAttribute('data-icon')).toBe('status-warning');
    expect(badge.textContent).toBe('읽기 문제 3');
  });

  it('draws the adoption version difference with the warning icon and no symbol text', () => {
    renderIn(<AdoptionBadge state="version-diff" text="버전 다름(저작 0.2.0)" />);
    const badge = screen.getByTestId('adoption-badge');
    expect(badge.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
    expect(badge.textContent).toBe(' 버전 다름(저작 0.2.0)');
    expect(screen.getByTestId('adoption-badge-text').textContent).toBe('버전 다름(저작 0.2.0)');
  });

  it('keeps every U7 and U9 message free of emoji in ko and en (the start and read-issue texts)', () => {
    for (const bundle of [U7_MESSAGES, U9_MESSAGES]) {
      for (const lang of ['ko', 'en'] as const) {
        const hits = Object.entries(bundle[lang]).filter(([, v]) => EMOJI.test(v));
        expect(hits, lang).toEqual([]);
      }
    }
    expect([U7_MESSAGES.ko['u7.top.start'], U7_MESSAGES.en['u7.top.start']]).toEqual([
      '시연 시작',
      'Start walkthrough',
    ]);
    expect([U9_MESSAGES.ko['u9.badge.readIssues'], U9_MESSAGES.en['u9.badge.readIssues']]).toEqual([
      '읽기 문제 {n}',
      'Read issues {n}',
    ]);
  });
});
