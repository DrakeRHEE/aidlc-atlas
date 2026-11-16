// U18 one card spec (BR118.1, BR118.2; AC3.1.1, AC3.1.2; NFR1.183): the optional unit beside
// the value, the three-row structure with the root test id kept on the inner .atlas-metric
// (the new .atlas-metric-box wrapper carries no test id, so earlier selectors keep working),
// the CSS-only 28 -> 24 -> 20 px value steps (jsdom computes no container query - the rules
// are asserted on the stylesheet text; the real steps run end to end, NFR1.184), the hero card
// on the same frame, and no measuring: no size-observer construction, no resize listener.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeroMetricCard, MetricCard } from '../../../src/web/app-shell/visual/index.ts';
import { renderIn } from '../../u10-visual-kit/web/render.tsx';

// Vitest runs from the project root.
const CSS = readFileSync(join(process.cwd(), 'src/web/app-shell/visual/visual-kit.css'), 'utf8');
/** The declarations of one CSS rule in visual-kit.css (first occurrence). */
const rule = (selector: string): string => {
  const at = CSS.indexOf(`${selector} {`);
  return at < 0 ? '' : CSS.slice(at, CSS.indexOf('}', at));
};

const HERO = {
  label: '사람 차례',
  value: '22%',
  secondary: '대기 3.2h / 경과 14.5h',
  meaning: '사람을 기다린 시간의 몫',
  points: [0.18, 0.2, 0.2, 0.21, 0.25, 0.3, 0.1, 0.22],
} as const;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('U18 MetricCard unit prop (C37, AC3.1.1)', () => {
  // U37 (BR373.3): the unit is the body type step (normal weight), no longer 0.6 em.
  it('draws the unit at the body size beside the value, inside the nowrap value line', () => {
    renderIn(
      <MetricCard label="경과 시간" value="56.0" unit="h" testids={{ value: 'card-value' }} />,
    );
    const value = screen.getByTestId('card-value');
    expect(value.textContent).toBe('56.0 h');
    const unit = value.querySelector('.atlas-metric__unit');
    expect(unit?.textContent).toBe(' h');
    // The unit sits inside the value span, so the nowrap rule covers value + unit together.
    expect(unit?.closest('.atlas-number')).not.toBeNull();
    expect(rule('.atlas-metric__unit')).toContain('font-size: var(--atlas-font-body-size)');
  });

  it('renders a unit with markup as plain text and no unit element without the prop', () => {
    const { container, unmount } = renderIn(
      <MetricCard label="x" value="1" unit="<img src=x onerror=alert(1)>" />,
    );
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeTruthy();
    unmount();
    const plain = renderIn(<MetricCard label="x" value="1" testids={{ value: 'v' }} />);
    expect(plain.container.querySelector('.atlas-metric__unit')).toBeNull();
    expect(screen.getByTestId('v').textContent).toBe('1');
  });
});

describe('U18 MetricCard structure (BR118.1)', () => {
  it('keeps the root test id on .atlas-metric inside the test-id-less .atlas-metric-box', () => {
    renderIn(
      <MetricCard
        label="조직"
        value={4}
        secondary="샘플"
        testids={{ root: 'card', value: 'card-value', secondary: 'card-secondary' }}
      />,
    );
    const card = screen.getByTestId('card');
    expect(card.className).toBe('atlas-metric');
    const box = card.parentElement!;
    expect(box.className).toBe('atlas-metric-box');
    expect(box.getAttribute('data-testid')).toBeNull();
    // Three rows in order: label, value, secondary.
    expect(card.textContent).toBe('조직4 샘플');
    expect(within(card).getByText('4').className).toBe('atlas-number');
    expect(screen.getByTestId('card-secondary').textContent).toBe('샘플');
  });

  // U37 (BR373.3): two steps now - display 32/40 -> metric 24/30 below W(32) = 212, with the
  // W(24) = 159 floor (was 28 -> 24 -> 20 px above the W(20) = 133 floor).
  it('steps the value display -> metric with container queries only, above the W(24) floor', () => {
    // jsdom computes no container query; the stylesheet carries the whole behaviour (CSS only,
    // BR118.1) and the end-to-end probe executes both steps (NFR1.184).
    expect(rule('.atlas-metric-box')).toContain('container-type: inline-size');
    expect(rule('.atlas-metric-box')).toContain('min-inline-size: 159px');
    const value = rule('.atlas-metric .atlas-number');
    expect(value).toContain('font-size: var(--atlas-font-display-size)');
    expect(value).toContain('white-space: nowrap');
    const steps = [
      ...CSS.matchAll(
        /@container \(max-width: (\d+)px\) \{\s*\.atlas-metric \.atlas-number \{\s*font-size: var\(--atlas-font-(\w+)-size\);/g,
      ),
    ];
    expect(steps.map((m) => [m[1], m[2]])).toEqual([['211', 'metric']]);
  });
});

// U25 (BR235.2, NFR3.252): the value-aside slot. Its tests live in this owner folder so the
// U18-scoped run keeps MetricCard.tsx at its path target on its own (team.md owner rule).
describe('U25 MetricCard valueAside (BR235.2)', () => {
  it('draws the same DOM as before without the slot (undefined, null or false)', () => {
    const props = { label: '조직', value: 4, secondary: '샘플' } as const;
    const { container: plain, unmount } = renderIn(<MetricCard {...props} />);
    const before = plain.innerHTML;
    unmount();
    for (const aside of [undefined, null, false]) {
      const { container, unmount: done } = renderIn(<MetricCard {...props} valueAside={aside} />);
      expect(container.innerHTML).toBe(before);
      expect(container.querySelector('.atlas-metric__aside')).toBeNull();
      done();
    }
    // U40 review Minor 4: an empty text still draws the aside span, as before U40.
    const { container: empty } = renderIn(<MetricCard {...props} valueAside="" />);
    expect(empty.querySelector('.atlas-metric__aside')).not.toBeNull();
  });

  it('puts the slot inside the value Box right after .atlas-number, on the nowrap line', () => {
    renderIn(
      <MetricCard
        label="사람 차례"
        value="27.7%"
        valueAside={<span data-testid="chip">▲ +2.3%p</span>}
        secondary="보조"
        testids={{ value: 'card-value', secondary: 'card-secondary' }}
      />,
    );
    const value = screen.getByTestId('card-value');
    const number = value.querySelector('.atlas-number')!;
    const aside = screen.getByTestId('metric-value-aside');
    expect(number.parentElement).toBe(value);
    expect(aside.parentElement).toBe(value);
    expect(number.nextElementSibling).toBe(aside);
    expect(within(aside).getByTestId('chip').textContent).toBe('▲ +2.3%p');
    // The number text itself is unchanged (the chip is outside .atlas-number).
    expect(number.textContent).toBe('27.7%');
    // U37 (BR372.3): 6px -> the xxs token (4px).
    expect(rule('.atlas-metric__aside')).toContain('margin-inline-start: var(--atlas-space-xxs)');
    expect(rule('.atlas-metric :has(> .atlas-metric__aside)')).toContain('white-space: nowrap');
  });

  it('keeps the secondary line as the value Box next sibling, and the hero card passes the slot', () => {
    const { unmount } = renderIn(
      <MetricCard
        label="x"
        value="1"
        valueAside="aside"
        secondary="보조"
        testids={{ value: 'card-value', secondary: 'card-secondary' }}
      />,
    );
    expect(screen.getByTestId('card-value').nextElementSibling).toBe(
      screen.getByTestId('card-secondary'),
    );
    unmount();
    const hero = renderIn(<HeroMetricCard {...HERO} valueAside={<b>chip</b>} />);
    expect(screen.getByTestId('metric-value-aside').textContent).toBe('chip');
    hero.unmount();
    // An empty hero card (no value, no points) shows no slot even when given one.
    renderIn(
      <HeroMetricCard {...HERO} value={null} points={[null, null]} valueAside={<b>chip</b>} />,
    );
    expect(screen.queryByTestId('metric-value-aside')).toBeNull();
  });
});

describe('U18 HeroMetricCard on the frame (BR118.2)', () => {
  it('draws label, value and secondary through the MetricCard skeleton with sparkline below', () => {
    renderIn(<HeroMetricCard {...HERO} />);
    const hero = screen.getByTestId('hero-metric-card');
    const metric = hero.querySelector('.atlas-metric');
    expect(metric).not.toBeNull();
    expect(metric?.parentElement?.className).toBe('atlas-metric-box');
    expect(within(metric as HTMLElement).getByTestId('hero-metric-value').textContent).toBe(
      '22% 대기 3.2h / 경과 14.5h',
    );
    // Sparkline and meaning are children of the same frame, below the value body.
    expect(metric?.querySelector('.atlas-sparkline')).not.toBeNull();
    expect(within(metric as HTMLElement).getByTestId('hero-metric-meaning').textContent).toBe(
      HERO.meaning,
    );
    // The dead hand-drawn hero value class is gone from the stylesheet.
    expect(CSS).not.toContain('.atlas-hero__value');
  });
});

// U38 (BR386.1, AC6.2.1, AC6.2.3; NFR9.382): the `hero` frame of MetricCard. Its expectations live
// in this owner folder, so the U18-scoped run keeps MetricCard.tsx at its path target on its own
// (team.md owner rule); the frame height itself is measured by the U38 e2e.
describe('U38 MetricCard hero frame (BR386.1)', () => {
  it('draws the fixed hero frame, the small bold label and a one-line secondary', () => {
    renderIn(
      <MetricCard
        hero
        label="사람 차례"
        value="22%"
        secondary="대기 3.2h / 경과 14.5h"
        testids={{ root: 'card', secondary: 'secondary' }}
      />,
    );
    const card = screen.getByTestId('card');
    expect(card.className).toBe('atlas-metric atlas-metric--hero');
    expect(card.firstElementChild!.tagName).toBe('SMALL');
    expect(card.firstElementChild!.textContent).toBe('사람 차례');
    const line = screen.getByTestId('secondary').querySelector('.atlas-metric__one-line');
    expect(line?.textContent).toBe('대기 3.2h / 경과 14.5h');
  });

  it('keeps every other card as before: no hero class, key label, secondary unwrapped', () => {
    renderIn(
      <MetricCard
        label="비용"
        value="$1"
        secondary="보조"
        testids={{ root: 'card', secondary: 's' }}
      />,
    );
    expect(screen.getByTestId('card').className).toBe('atlas-metric');
    expect(screen.getByTestId('s').querySelector('.atlas-metric__one-line')).toBeNull();
    expect(screen.getByTestId('s').textContent).toBe('보조');
  });

  it('fixes the hero frame at 136px as a flex column with the sparkline at the bottom', () => {
    expect(rule('.atlas-metric--hero')).toContain('block-size: 136px');
    expect(rule('.atlas-metric--hero')).toContain('flex-direction: column');
    expect(rule('.atlas-metric--hero > .atlas-sparkline')).toContain('margin-block-start: auto');
    expect(rule('.atlas-metric__one-line')).toContain('text-overflow: ellipsis');
    // The 96 px floor of the other cards is unchanged.
    expect(rule('.atlas-metric')).toContain('min-height: 96px');
  });

  it('draws the hero card frame through MetricCard with the empty secondary placeholder', () => {
    renderIn(<MetricCard hero label="x" value="1" testids={{ root: 'card' }} />);
    const card = screen.getByTestId('card');
    expect(card.querySelector('.atlas-metric__secondary')).not.toBeNull();
    expect(card.querySelector('.atlas-metric__one-line')).toBeNull();
  });
});

describe('U18 no measuring (NFR1.183)', () => {
  it('constructs no size observer and adds no resize listener when cards render', () => {
    const constructed = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor() {
          constructed();
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const addListener = vi.spyOn(window, 'addEventListener');
    const resizeListeners = () =>
      addListener.mock.calls.filter(([type]) => type === 'resize').length;
    const { unmount } = renderIn(
      <MetricCard label="비용" value="$1,234,567.89" unit="USD" secondary="보조" />,
    );
    // MetricCard itself registers nothing on the window.
    expect(resizeListeners()).toBe(0);
    const before = resizeListeners();
    const hero = renderIn(<HeroMetricCard {...HERO} />);
    const heroAdded = resizeListeners() - before;
    // The hero card's own code measures nothing either; Cloudscape's Container registers one
    // internal resize listener of its own (pre-existing since U10, library-internal). Pin it
    // so a second, new listener fails here.
    expect(heroAdded).toBeLessThanOrEqual(1);
    expect(constructed).not.toHaveBeenCalled();
    hero.unmount();
    unmount();
  });
});

// U40 (BR402.6, NFR1.402): the KPI row's two optional props; without them the DOM is as before.
describe('U40 MetricCard numberSize and secondaryLines', () => {
  it('puts the metric frame on the root, the value test id on the number span and the unit beside it', () => {
    renderIn(
      <MetricCard
        label="경과"
        value="38.4"
        unit="h"
        numberSize="metric"
        testids={{ root: 'card', value: 'card-value' }}
      />,
    );
    expect(screen.getByTestId('card').className).toContain('atlas-metric--metric');
    const value = screen.getByTestId('card-value');
    expect(value.tagName).toBe('SPAN');
    expect(value.className).toBe('atlas-number');
    expect(value.textContent).toBe('38.4');
    expect(value.nextElementSibling?.className).toBe('atlas-metric__unit');
    expect(value.nextElementSibling?.textContent?.trim()).toBe('h');
  });

  it('draws the metric label as the small bold line, and a link label when given', () => {
    renderIn(
      <MetricCard
        label="추적"
        value="6/7"
        numberSize="metric"
        href="/x?tab=trace"
        testids={{ root: 'card', link: 'card-link' }}
      />,
    );
    expect(screen.getByTestId('card-link').getAttribute('href')).toBe('/x?tab=trace');
    expect(screen.getByTestId('card').firstElementChild?.textContent).toBe('추적');
  });

  it('keeps a secondary place of the given lines with a text, cut by the line clamp', () => {
    renderIn(
      <MetricCard
        label="사람 결정"
        value="12"
        secondary="참여자 3명"
        secondaryLines={2}
        numberSize="metric"
        testids={{ secondary: 'card-secondary' }}
      />,
    );
    const lines = within(screen.getByTestId('card-secondary')).getByText('참여자 3명');
    expect(lines.className).toBe('atlas-metric__lines');
    expect(lines.style.getPropertyValue('--atlas-metric-lines')).toBe('2');
  });

  it('keeps the same place without a text (no test id, hidden from screen readers)', () => {
    const { container } = renderIn(
      <MetricCard label="대기" value="4.8" secondaryLines={2} numberSize="metric" />,
    );
    const place = container.querySelector('.atlas-metric__lines') as HTMLElement;
    expect(place.getAttribute('aria-hidden')).toBe('true');
    expect(place.style.getPropertyValue('--atlas-metric-lines')).toBe('2');
    expect(container.querySelector('.atlas-metric__secondary')).toBeNull();
  });

  it('keeps the display value Box with the lines alone, and the earlier DOM without either prop', () => {
    const lines = renderIn(
      <MetricCard label="a" value="1" secondaryLines={1} testids={{ value: 'v1', root: 'r1' }} />,
    );
    expect(screen.getByTestId('v1').querySelector('.atlas-number')?.textContent).toBe('1');
    expect(screen.getByTestId('r1').className).toBe('atlas-metric');
    lines.unmount();
    const { container } = renderIn(
      <MetricCard label="a" value="1" unit="h" testids={{ value: 'v2', root: 'r2' }} />,
    );
    expect(screen.getByTestId('r2').className).toBe('atlas-metric');
    expect(
      screen.getByTestId('v2').querySelector('.atlas-number .atlas-metric__unit'),
    ).not.toBeNull();
    expect(container.querySelector('.atlas-metric__lines')).toBeNull();
    expect(container.querySelector('.atlas-metric__secondary')).not.toBeNull();
  });

  it('sets the metric number size after the container step and clamps the lines (stylesheet)', () => {
    expect(rule('.atlas-metric--metric .atlas-number')).toContain('var(--atlas-font-metric-size)');
    expect(CSS.indexOf('.atlas-metric--metric .atlas-number {')).toBeGreaterThan(
      CSS.indexOf('@container (max-width: 211px)'),
    );
    expect(rule('.atlas-metric__lines')).toContain('-webkit-line-clamp: var(--atlas-metric-lines)');
    expect(rule('.atlas-metric__lines')).toContain('overflow: hidden');
  });
});
