// U11 summary tab (BR84.2, BR84.3, BR84.5, BR84.6, NFR6.11; AC5.1.2): elapsed and wait as the
// summary line of before, people's decisions and participants from a fixed event vector, the
// "시간 정보 없음" and no-event cases, the cost slot only while U5 fills it, and the trace
// summary and version slots drawn with the { intentKey } context of before.
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { loadRegistrations, type UnitRegistration } from '../../../src/web/app-shell/registry.ts';
import { SummaryTab } from '../../../src/web/u4-decisions-time/SummaryTab.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { approval, at, event, rejection } from '../../u4-decisions-time/fixtures/time-inputs.ts';
import {
  CLONE_KIM,
  detailOf,
  fixture,
  makeU4Fake,
  timelineOf,
} from '../../u4-decisions-time/web/helpers.ts';
import { makeU5Fake, u5Handlers } from '../../u5-cost/web/helpers.ts';
import { renderPart } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

beforeEach(() => {
  const handlers = u5Handlers(makeU5Fake(), makeFake(), makeU4Fake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

/** 3 people's decisions, 2 participants of whom 1 unresolved (BR84.5 vector). */
const VECTOR: DecisionEvent[] = [
  approval('A1', at('10:00')),
  rejection('R1', at('10:05')),
  event({
    eventId: 'a-unresolved',
    occurredAt: at('10:10'),
    personKey: 'unresolved:c9',
    personId: null,
    personBasis: 'unresolved',
    displayName: '미확인',
  }),
  { ...approval('auto', at('10:20')), subkind: 'autonomous' },
  event({
    eventId: 'rv',
    occurredAt: at('10:30'),
    kind: 'review',
    letter: 'RV',
    subkind: null,
    actorKind: 'ai-reviewer',
    personKey: 'ai:reviewer',
    personId: null,
    personBasis: null,
    displayName: 'reviewer',
  }),
  event({
    eventId: 'q',
    occurredAt: at('09:00'),
    kind: 'question',
    letter: null,
    subkind: null,
    actorKind: 'agent',
    personKey: 'agent',
  }),
];

const text = (id: string) => screen.getByTestId(id).textContent;

describe('summary tab (BR84.5)', () => {
  it('shows elapsed and wait as the summary line of before (AC3.1.1 value)', async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    renderPart(<SummaryTab />, detailOf(t));
    // U40 (BR402.1, BR402.6): the one "경과 4.1h (대기 1.6h)" cell became two KPI cells, each a
    // metric number with the unit "h" beside it - the same two values.
    expect(text('u4-summary-value')).toBe('4.1');
    expect(text('u4-summary-wait')).toBe('1.6');
    expect(screen.getByTestId('u4-summary-value').nextElementSibling?.textContent?.trim()).toBe(
      'h',
    );
    expect(screen.getByTestId('u4-summary').textContent).toContain('완료된 단계 실행만 더합니다');
  });

  it("counts 3 people's decisions and 2 participants, 1 of them unresolved", async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    renderPart(<SummaryTab />, detailOf(t, { events: VECTOR }));
    expect(text('u4-summary-human')).toBe('3건');
    // U40 (BR402.2): participants are the decisions cell's secondary line now.
    expect(text('u4-summary-participants')).toBe('참여자 2명 (미확인 1)');
  });

  // U40 (BR402.7): "—" in the number places, the reason in the secondary lines.
  it("says '시간 정보 없음' for the numbers of an intent without audit entries", async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    renderPart(<SummaryTab />, detailOf(t, { hasAudit: false }));
    expect(text('u4-summary-value')).toBe('—');
    expect(text('u4-summary-human')).toBe('—');
    expect(text('u4-summary-participants')).toBe('시간 정보 없음');
  });

  it('shows 0 decisions and 0 participants for an intent without events (NFR6.11)', async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    renderPart(<SummaryTab />, detailOf(t, { events: [], segments: [] }));
    expect(text('u4-summary-human')).toBe('0건');
    expect(text('u4-summary-participants')).toBe('참여자 0명');
  });

  it('draws the cost slot only while U5 fills intent.detail.cost (BR84.6)', async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    const { unmount } = renderPart(<SummaryTab />, detailOf(t));
    expect(screen.getByTestId('slot-intent.detail.cost')).toBeTruthy();
    expect(screen.getByTestId('u4-summary').textContent).toContain('비용');
    unmount();
    const withoutCost = loadRegistrations().filter((r) => r.unit !== 'u5-cost');
    renderPart(<SummaryTab />, detailOf(t), { registrations: withoutCost });
    expect(screen.queryByTestId('slot-intent.detail.cost')).toBeNull();
    expect(screen.getByTestId('u4-summary').textContent).not.toContain('비용');
  });

  it('draws the trace summary and version slots with the { intentKey } context (BR84.3)', async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    const probe: UnitRegistration = {
      unit: 'u9-probe',
      routes: [],
      menu: [],
      messages: { ko: {}, en: {} },
      slots: {
        'intent.detail.traceSummary': ({ context }) => <span>trace:{context.intentKey}</span>,
      },
    };
    // U9 fills this slot now; the test app leaves U9 out so the probe is the slot's filler.
    const withoutU9 = loadRegistrations().filter((r) => r.unit !== 'u9-traceability');
    renderPart(<SummaryTab />, detailOf(t), { registrations: [...withoutU9, probe] });
    expect(text('slot-intent.detail.traceSummary')).toBe(`trace:${t.intentKey}`);
    await waitFor(() => expect(screen.getByTestId('slot-intent.detail.version')).toBeTruthy());
  });
});
