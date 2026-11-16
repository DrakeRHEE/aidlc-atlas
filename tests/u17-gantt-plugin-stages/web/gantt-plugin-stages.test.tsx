// U17 gantt phase groups and plugin rows on the screen (BR130.2-BR130.4, BR130.6; AC6.1.1,
// AC6.2.2, AC6.2.3, AC8.1.1, AC8.1.2; NFR3.172, NFR8.171): the phase heads with their stage
// count, the elapsed sum only while collapsed, folding by click, Enter and Space with
// aria-expanded / aria-controls, [모두 접기] / [모두 펼치기], the time axis unchanged by folding,
// the hidden bars leaving the keyboard order, one-line rows with no phase chip, the ⬢ badge with
// '(지금 꺼짐)', the bar-less planned plugin row, and the ko / en texts.
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PluginAttribution, StageRun } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { GanttTimeline } from '../../../src/web/u4-decisions-time/timeline/GanttTimeline.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { row } from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import { at, run } from '../../u4-decisions-time/fixtures/time-inputs.ts';
import {
  CLONE_KIM,
  detailOf,
  fixture,
  makeU4Fake,
  timelineOf,
  u4Handlers,
} from '../../u4-decisions-time/web/helpers.ts';
import { renderPart } from '../../u11-intent-detail/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

beforeEach(() => {
  const handlers = u4Handlers(makeU4Fake(), makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const done = (id: string, stage: string, from: string, to: string, extra: Partial<StageRun> = {}) =>
  run({
    stageRunId: id,
    stage,
    startedAt: at(from),
    completedAt: at(to),
    outcome: 'approved',
    ...extra,
  });

const attribution = (
  slug: string,
  overrides: Partial<PluginAttribution> = {},
): PluginAttribution => ({
  slug,
  plugin: 'prd-doc',
  phase: 'operation',
  enabledNow: true,
  ...overrides,
});

// Two phases with runs, a construction head with two units, a plugin run, a plugin run of a
// plugin that is off now, and a planned (never run) plugin stage.
const RUNS: StageRun[] = [
  done('r1', 'intent-capture', '07:00', '08:00', { phase: 'ideation' }),
  done('r2', 'requirements-analysis', '08:00', '11:00', { phase: 'inception' }),
  done('r3', 'code-generation', '11:00', '12:00', { unit: 'u1', phase: 'construction' }),
  done('r4', 'code-generation', '12:00', '13:00', { unit: 'u2', phase: 'construction' }),
  done('r5', 'prd-doc-generate', '13:00', '15:00', { phase: 'operation' }),
  done('r6', 'ux-audit', '15:00', '16:00', { phase: 'operation' }),
];
const CHECKLIST = [
  row('intent-capture', 'x', 'ideation'),
  row('requirements-analysis', 'x', 'inception'),
  row('code-generation', 'x', 'construction'),
  row('prd-doc-generate', 'x', 'operation'),
  row('prd-doc-review', ' ', 'operation'),
  row('ux-audit', 'x', 'operation'),
];
const PLUGIN_STAGES: PluginAttribution[] = [
  attribution('prd-doc-generate'),
  attribution('prd-doc-review'),
  attribution('ux-audit', { plugin: 'review-kit', enabledNow: false }),
];

async function renderGantt(
  options: {
    runs?: StageRun[];
    checklist?: typeof CHECKLIST;
    pluginStages?: PluginAttribution[];
    lang?: 'ko' | 'en';
  } = {},
) {
  const timeline = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  const select = vi.fn();
  const data = detailOf(timeline, {
    runs: options.runs ?? RUNS,
    checklist: options.checklist ?? CHECKLIST,
    pluginStages: options.pluginStages ?? PLUGIN_STAGES,
    now: Date.parse(at('18:00')),
    select,
  });
  renderPart(<GanttTimeline />, data, options.lang ? { lang: options.lang } : {});
  // U40 (NFR9.403): the body loads from the lazy `gantt` chunk; wait for the chart.
  await screen.findByTestId('u4-gantt-chart', {}, { timeout: 4000 });
  return { select };
}

const groupHeads = () => screen.getAllByTestId('u4-gantt-group-head');
const groupToggles = () => screen.getAllByTestId('u4-gantt-group-toggle');
const rowHeads = () => screen.getAllByTestId('u4-gantt-row-head');
const bars = () => screen.queryAllByTestId('u4-gantt-bar');
const axisText = () => screen.getByTestId('u4-gantt-list').parentElement!.textContent;
const headOf = (stage: string) => rowHeads().find((h) => h.textContent?.includes(stage) === true)!;

describe('phase heads (BR130.1, BR130.2, AC8.1.1)', () => {
  it('draws one head per phase in order with the stage count and no elapsed while expanded', async () => {
    await renderGantt();
    expect(groupHeads().map((h) => h.getAttribute('data-group'))).toEqual([
      'ideation',
      'inception',
      'construction',
      'operation',
    ]);
    // code-generation counts once although it has two unit rows; the planned plugin row counts.
    expect(groupHeads().map((h) => h.textContent)).toEqual([
      '아이디어 (1)',
      '인셉션 (1)',
      '구축 (1)',
      '운영 (3)',
    ]);
    expect(groupHeads().every((h) => h.textContent?.includes('경과') === false)).toBe(true);
  });

  it('adds the elapsed sum of its stage rows to a collapsed head, unit rows excluded', async () => {
    await renderGantt();
    const inception = groupToggles()[1]!;
    fireEvent.click(inception);
    expect(inception.textContent).toBe('인셉션 (1) · 경과 3.0h');
    // Construction: the head bar covers both unit runs, so the sum is 2 h, never 2 + 1 + 1.
    fireEvent.click(groupToggles()[2]!);
    expect(groupToggles()[2]!.textContent).toBe('구축 (1) · 경과 2.0h');
  });

  it('puts a row of an unknown phase in the one 기타 head at the end (Q1 A, Q2 A)', async () => {
    await renderGantt({
      runs: [
        done('r1', 'intent-capture', '07:00', '08:00', { phase: 'ideation' }),
        done('r9', 'odd-stage', '08:00', '09:00', { phase: 'testing' }),
      ],
      checklist: [],
      pluginStages: [],
    });
    expect(groupHeads().map((h) => h.getAttribute('data-group'))).toEqual(['ideation', 'other']);
    expect(groupHeads()[1]!.textContent).toBe('기타 (1)');
  });
});

describe('folding a phase group (BR130.3, AC8.1.2, NFR3.172)', () => {
  it('is a button with aria-expanded over its own bar region and hides every row of the group', async () => {
    await renderGantt();
    const operation = groupToggles()[3]!;
    expect(operation.getAttribute('aria-expanded')).toBe('true');
    expect(operation.getAttribute('aria-controls')).toBe('u4-gantt-group-operation');
    expect(document.getElementById('u4-gantt-group-operation')).not.toBeNull();
    const before = bars().length;
    fireEvent.click(operation);
    expect(operation.getAttribute('aria-expanded')).toBe('false');
    expect(rowHeads().some((h) => h.textContent?.includes('prd-doc-generate') === true)).toBe(
      false,
    );
    // The two operation bars left the keyboard order with their rows.
    expect(bars()).toHaveLength(before - 2);
    // Folded, the region is still in the document (aria-controls always resolves) but empty.
    expect(document.getElementById('u4-gantt-group-operation')!.childElementCount).toBe(0);
  });

  it('folds and unfolds with Enter and Space and keeps the time axis unchanged (review R-3)', async () => {
    const user = userEvent.setup();
    await renderGantt();
    const axis = axisText();
    const construction = groupToggles()[2]!;
    construction.focus();
    await user.keyboard('{Enter}');
    expect(construction.getAttribute('aria-expanded')).toBe('false');
    expect(axisText()).toBe(axis);
    await user.keyboard(' ');
    expect(construction.getAttribute('aria-expanded')).toBe('true');
    expect(axisText()).toBe(axis);
  });

  it('gives each stage head its own expansion back when the group opens again', async () => {
    await renderGantt();
    fireEvent.click(screen.getByTestId('u4-gantt-expand'));
    expect(bars().filter((b) => b.getAttribute('data-unit') !== '')).toHaveLength(2);
    fireEvent.click(groupToggles()[2]!);
    expect(bars().filter((b) => b.getAttribute('data-unit') !== '')).toHaveLength(0);
    fireEvent.click(groupToggles()[2]!);
    expect(screen.getByTestId('u4-gantt-expand').getAttribute('aria-expanded')).toBe('true');
    expect(bars().filter((b) => b.getAttribute('data-unit') !== '')).toHaveLength(2);
  });

  it('folds every group with [모두 접기] and the label flips to [모두 펼치기]', async () => {
    await renderGantt();
    const all = screen.getByTestId('u4-gantt-fold-all');
    expect(all.textContent).toContain('모두 접기');
    fireEvent.click(all);
    expect(groupToggles().every((g) => g.getAttribute('aria-expanded') === 'false')).toBe(true);
    expect(screen.queryAllByTestId('u4-gantt-row-head')).toHaveLength(0);
    expect(bars()).toHaveLength(0);
    expect(all.textContent).toContain('모두 펼치기');
    fireEvent.click(all);
    expect(groupToggles().every((g) => g.getAttribute('aria-expanded') === 'true')).toBe(true);
    expect(bars().length).toBeGreaterThan(0);
  });
});

describe('one-line rows and the plugin badge (BR130.4, AC6.1.1, AC6.2.3)', () => {
  it('drops the per-row phase chip and name, leaving one line', async () => {
    await renderGantt();
    expect(screen.queryAllByTestId('u4-gantt-phase')).toHaveLength(0);
    expect(document.querySelector('.u4-gantt-chip')).toBeNull();
    const head = headOf('intent-capture');
    expect(head.textContent).toBe('intent-capture');
  });

  it('marks a plugin row with ⬢, a plugin-colour border and the badge words', async () => {
    await renderGantt();
    const head = headOf('prd-doc-generate');
    const badge = within(head).getByTestId('plugin-stage-badge');
    expect(within(badge).getByTestId('plugin-stage-badge-icon').textContent).toBe('⬢');
    expect(within(badge).getByTestId('plugin-stage-badge-text').textContent).toBe(
      'prd-doc 플러그인이 추가한 단계',
    );
    expect(head.getAttribute('data-plugin')).toBe('prd-doc');
    expect(head.className).toContain('u4-gantt-head-plugin');
    expect(head.style.borderColor).toBe('var(--atlas-g-plugin-stage)');
    // An ordinary stage carries no badge at all (AC6.2.4).
    expect(within(headOf('intent-capture')).queryByTestId('plugin-stage-badge')).toBeNull();
  });

  it("adds '(지금 꺼짐)' to the badge of a plugin that is off now and keeps the bar (AC6.2.3)", async () => {
    await renderGantt();
    const head = headOf('ux-audit');
    expect(within(head).getByTestId('plugin-stage-badge-text').textContent).toBe(
      'review-kit 플러그인이 추가한 단계 (지금 꺼짐)',
    );
    expect(bars().some((b) => b.getAttribute('data-stage') === 'ux-audit')).toBe(true);
  });
});

describe('the planned plugin row (BR130.6, AC6.2.2)', () => {
  it('draws a checklist-only plugin stage as a row with no bar, outside the keyboard order', async () => {
    await renderGantt();
    const head = headOf('prd-doc-review');
    expect(within(head).getByTestId('u4-gantt-planned').textContent).toBe('예정');
    expect(within(head).getByTestId('plugin-stage-badge-text').textContent).toBe(
      'prd-doc 플러그인이 추가한 단계',
    );
    expect(bars().some((b) => b.getAttribute('data-stage') === 'prd-doc-review')).toBe(false);
    // Its lane is there (the row is drawn) but holds no bar.
    const lanes = screen.getAllByTestId('u4-gantt-lane');
    expect(lanes).toHaveLength(rowHeads().length);
  });

  it('leaves an ordinary planned stage out of the gantt, as before (FR8.2)', async () => {
    await renderGantt({
      checklist: [...CHECKLIST, row('build-and-test', ' ', 'construction')],
    });
    expect(rowHeads().some((h) => h.textContent?.includes('build-and-test') === true)).toBe(false);
  });
});

describe('the texts in both languages (NFR8.171)', () => {
  it('writes the heads, the fold-all button and the badge in English too', async () => {
    await renderGantt({ lang: 'en' });
    expect(groupHeads().map((h) => h.textContent)).toEqual([
      'Ideation (1)',
      'Inception (1)',
      'Construction (1)',
      'Operation (3)',
    ]);
    expect(screen.getByTestId('u4-gantt-fold-all').textContent).toContain('Collapse all');
    fireEvent.click(groupToggles()[1]!);
    expect(groupToggles()[1]!.textContent).toBe('Inception (1) · elapsed 3.0h');
    expect(
      within(headOf('prd-doc-review')).getByTestId('plugin-stage-badge-text').textContent,
    ).toBe('Stage added by the prd-doc plugin');
    expect(within(headOf('prd-doc-review')).getByTestId('u4-gantt-planned').textContent).toBe(
      'Planned',
    );
    expect(within(headOf('ux-audit')).getByTestId('plugin-stage-badge-text').textContent).toBe(
      'Stage added by the review-kit plugin (off now)',
    );
  });
});
