// U40 intent detail header (BR401.1-BR401.3; AC9.3.1, AC9.3.3-AC9.3.5; NFR2.401, NFR3.403): the
// four key-value cells in the order status · plan · current stage · start, the five-phase strip
// under them (fixed order, colour dot, screen-language name, status glyph, ONE screen-reader
// text per phase), a classic intent's missing phase drawn as skipped, the dash for an empty
// map, a name outside the five never in the DOM, and both languages. Made-up intents only.
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IntentDetail } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { IntentDetailHeader } from '../../../src/web/u1-walking-skeleton/IntentDetailHeader.tsx';
import { demoData } from '../../u1-walking-skeleton/web/helpers/fake-api.ts';
import {
  progressFake,
  progressRow,
  renderInShell,
  u14Handlers,
} from '../../u14-polish-fixes/web/helpers.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const base = demoData().intents.find((i) => i.label === 'order-history-export')!;

beforeEach(() => {
  const progress = progressFake();
  progress.rows.set(base.intentKey, progressRow(base.intentKey, 9, 11));
  const handlers = u14Handlers(makeFake(), progress);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const ALL_FIVE = {
  Initialization: 'Verified',
  Ideation: 'Skipped',
  Inception: 'Verified',
  Construction: 'Active',
  Operation: 'Pending',
} as const;

const draw = (phaseProgress: IntentDetail['phaseProgress'], lang: 'ko' | 'en' = 'ko') =>
  renderInShell(
    <IntentDetailHeader
      intent={{ ...base, scope: 'classic', phaseProgress }}
      pageDescription="설명"
    />,
    { lang },
  );

const items = () => screen.getAllByTestId('phase-strip-item');
const hiddenTexts = () =>
  items().map((li) => li.querySelector('.atlas-visually-hidden')?.textContent);

describe('header key-value row (BR401.1, AC9.3.1, AC9.3.5)', () => {
  it('draws four cells - status, plan, current stage, start - inside the header card', async () => {
    draw(ALL_FIVE);
    const card = screen.getByTestId('intent-detail-header-card');
    const labels = [...card.querySelectorAll('dt')].map((dt) => dt.textContent);
    expect(labels).toEqual(['상태', '플랜', '현재 단계', '시작일']);
    expect(card.textContent).toContain('classic');
    await waitFor(() =>
      expect(within(card).getByTestId('intent-progress').textContent).toBe(
        '✓ 완료 · 끝난 단계 9 / 11',
      ),
    );
    // The fifth "단계 진행" cell is gone: the strip holds the phases now.
    expect(labels).not.toContain('단계 진행');
  });
});

describe('phase strip (BR401.2, BR401.3, AC9.3.3, AC9.3.4)', () => {
  it('draws the five phases in order with the screen-language names and status glyphs', () => {
    draw(ALL_FIVE);
    expect(items().map((li) => li.dataset.phase)).toEqual([
      'initialization',
      'ideation',
      'inception',
      'construction',
      'operation',
    ]);
    const seen = items().map((li) => li.querySelector('[aria-hidden="true"]')?.textContent);
    expect(seen).toEqual(['초기화✓', '아이디어—', '인셉션✓', '구축●', '운영']);
  });

  it('reads each phase once - "<phase>: <status>" - with the visible part hidden (NFR3.403)', () => {
    draw(ALL_FIVE);
    expect(screen.getByRole('list', { name: '단계 진행' })).toBe(screen.getByTestId('phase-strip'));
    expect(hiddenTexts()).toEqual([
      '초기화: 확인됨',
      '아이디어: 건너뜀',
      '인셉션: 확인됨',
      '구축: 진행 중',
      '운영: 대기',
    ]);
    for (const li of items()) {
      expect(li.querySelectorAll('.atlas-visually-hidden')).toHaveLength(1);
      expect(li.querySelector('.u1-phase-strip__seen')?.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('colours each dot with its phase token only', () => {
    draw(ALL_FIVE);
    const dots = [...document.querySelectorAll<HTMLElement>('.u1-phase-strip__dot')];
    expect(dots.map((d) => d.style.backgroundColor)).toEqual([
      'var(--atlas-g-phase-initialization)',
      'var(--atlas-g-phase-ideation)',
      'var(--atlas-g-phase-inception)',
      'var(--atlas-g-phase-construction)',
      'var(--atlas-g-phase-operation)',
    ]);
  });

  it('draws a classic intent without ideation as skipped, without an error (AC9.3.4)', () => {
    draw({ Initialization: 'Verified', Inception: 'Verified', Construction: 'Active' });
    expect(items()).toHaveLength(5);
    expect(items()[1]!.dataset.status).toBe('Skipped');
    expect(hiddenTexts()[1]).toBe('아이디어: 건너뜀');
    expect(items()[4]!.dataset.status).toBe('Skipped');
  });

  it('shows the dash instead of the strip for an intent without recorded phases', () => {
    draw({});
    expect(screen.queryByTestId('phase-strip')).toBeNull();
    expect(screen.getByTestId('phase-strip-empty').textContent).toBe('—');
  });

  it('shows the dash for a record whose names are all outside the five (review Minor 5)', () => {
    draw({ Testing: 'Active', Review: 'Verified' } as IntentDetail['phaseProgress']);
    expect(screen.queryByTestId('phase-strip')).toBeNull();
    expect(screen.getByTestId('phase-strip-empty').textContent).toBe('—');
    expect(screen.getByTestId('intent-detail-header').textContent).not.toContain('Testing');
  });

  it('never puts a recorded name outside the five into the DOM (NFR2.401)', () => {
    draw({ ...ALL_FIVE, 'Plugin <b>Review</b>': 'Active' } as IntentDetail['phaseProgress']);
    expect(items()).toHaveLength(5);
    expect(screen.getByTestId('intent-detail-header').textContent).not.toContain('Review');
    expect(document.querySelector('b')).toBeNull();
  });

  it('writes the names and the statuses in English too', () => {
    draw(ALL_FIVE, 'en');
    expect(screen.getByRole('list', { name: 'Phase progress' })).toBeTruthy();
    expect(hiddenTexts()).toEqual([
      'Initialization: Verified',
      'Ideation: Skipped',
      'Inception: Verified',
      'Construction: Active',
      'Operation: Pending',
    ]);
    const card = screen.getByTestId('intent-detail-header-card');
    expect([...card.querySelectorAll('dt')].map((dt) => dt.textContent)).toEqual([
      'Status',
      'Plan',
      'Current stage',
      'Started',
    ]);
  });
});
