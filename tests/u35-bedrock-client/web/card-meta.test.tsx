// U35 card head (BR356.1, BR357.1; AC3.5.1-AC3.5.4; Q2 A): `{time} · {model name} · {cost}` - a
// number of cents as dollars with "(추정)" / "(estimated)", null as "비용 모름" / "Cost unknown", a
// known id as its name, an unknown id and fake as they are, and the first-made time of a cached
// briefing. Made-up values.
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../src/web/api/client.ts';
import { BriefingCard } from '../../../src/web/u11-briefing/briefing/BriefingCard.tsx';
import {
  briefingGet,
  done,
  renderPart,
  SPACE,
  state,
} from '../../u33-briefing-thread/web/helpers.tsx';
import type { BriefingView } from '../../../src/shared/contracts/index.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});
beforeEach(() => {
  vi.mocked(apiGet).mockImplementation(briefingGet(() => state()) as typeof apiGet);
});
afterEach(() => vi.restoreAllMocks());

function meta(view: Partial<BriefingView>, lang: 'ko' | 'en' = 'ko'): string {
  const { unmount } = renderPart(
    <BriefingCard
      state={done(view)}
      scope={{ spaceKey: SPACE }}
      reloaded={false}
      postFailed={false}
      onCreate={() => undefined}
    />,
    { lang },
  );
  const text = screen.getByTestId('briefing-meta').textContent ?? '';
  unmount();
  return text;
}

const OPUS = 'global.anthropic.claude-opus-5-5';

describe('U35 card head (BR357.1)', () => {
  it('shows the model name and the cost in dollars, estimated, in Korean and English', () => {
    expect(meta({ model: OPUS, estimatedCostCents: 15 })).toMatch(
      / · Claude Opus 5\.5 · \$0\.15 \(추정\)$/,
    );
    expect(meta({ model: OPUS, estimatedCostCents: 1_234 }, 'en')).toMatch(
      / · Claude Opus 5\.5 · \$12\.34 \(estimated\)$/,
    );
    expect(meta({ model: OPUS, estimatedCostCents: 0 })).toMatch(/ · \$0\.00 \(추정\)$/);
  });

  it('says the cost is unknown for null, in both languages (AC3.5.4)', () => {
    expect(meta({ model: OPUS, estimatedCostCents: null })).toMatch(
      / · Claude Opus 5\.5 · 비용 모름$/,
    );
    expect(meta({ model: OPUS, estimatedCostCents: null }, 'en')).toMatch(/ · Cost unknown$/);
  });

  it('shows an unknown id and fake as they are (Q2 A)', () => {
    expect(meta({ model: 'global.anthropic.claude-opus-9-9', estimatedCostCents: null })).toMatch(
      / · global\.anthropic\.claude-opus-9-9 · 비용 모름$/,
    );
    expect(meta({ model: 'fake', estimatedCostCents: null })).toMatch(/ · fake · 비용 모름$/);
    expect(meta({ model: 'us.anthropic.claude-haiku-5-5', estimatedCostCents: 1 })).toContain(
      'Claude Haiku 5.5 · $0.01',
    );
  });

  it('keeps the first-made time of a cached briefing at the front (AC3.5.3)', () => {
    const first = meta({ generatedAt: '2026-11-04T09:10:00.000Z', estimatedCostCents: 14 });
    const again = meta({ generatedAt: '2026-11-04T09:10:00.000Z', estimatedCostCents: 14 });
    expect(again).toBe(first);
    expect(first.split(' · ')).toHaveLength(3);
    const later = meta({ generatedAt: '2026-11-05T09:10:00.000Z', estimatedCostCents: 14 });
    expect(first).not.toBe(later);
  });
});
