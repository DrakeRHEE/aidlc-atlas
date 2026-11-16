// Outputs area and [Open] panel (BR31.1, BR31.2, AC3.2.1-AC3.2.3, NFR7.10, NFR10.6).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StageOutputFile } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { auditFile } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { row } from '../fixtures/timeline-builder.ts';
import { CLONE_KIM, fixture, makeU4Fake, timelineOf, u4Handlers, type FakeU4 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

function install(fake: FakeU4) {
  const handlers = u4Handlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}
beforeEach(() => install(makeU4Fake()));

const RECORD = 'aidlc/spaces/default/intents/260501-sample';
const output = (stage: string, name: string, unit: string | null = null): StageOutputFile => ({
  stage,
  unit,
  name,
  path: unit
    ? `${RECORD}/construction/${unit}/${stage}/${name}`
    : `${RECORD}/inception/${stage}/${name}`,
});

const awaiting = auditFile([
  { event: 'STAGE_STARTED', stage: 'requirements-analysis', timestamp: '2026-05-01T00:00:00Z' },
  {
    event: 'STAGE_AWAITING_APPROVAL',
    stage: 'requirements-analysis',
    timestamp: '2026-05-01T01:00:00Z',
  },
]);

async function openDetail(options: { audit?: string; query?: string; codeChanges?: boolean } = {}) {
  const stageOutputs = [
    output('requirements-analysis', 'requirements.md'),
    output('requirements-analysis', 'questions.md'),
    output('code-generation', 'code-summary.md', 'u1-sample'),
    output('code-generation', 'source-manifest.json', 'u1-sample'),
  ];
  const t = await timelineOf({
    audit: { [CLONE_KIM]: options.audit ?? awaiting },
    checklist: [
      row('requirements-analysis', '?', 'inception'),
      row('user-stories', ' ', 'inception'),
    ],
    stageOutputs,
    ...(options.codeChanges ? { codeChanges: [{ unit: 'u1-sample', writes: 7 }] } : {}),
  });
  const fake = makeU4Fake([t]);
  fake.contents.set(stageOutputs[0]!.path, {
    path: stageOutputs[0]!.path,
    text: '# 요구사항\n\n| FR | 내용 |\n|---|---|\n| FR1 | 내보내기 |\n',
    truncated: false,
    size: 60,
  });
  install(fake);
  // U11 (BR84.2): the outputs area is in the outputs tab now.
  renderApp(`/intents/${encodeURIComponent(t.intentKey)}${options.query ?? '?tab=outputs'}`);
  return screen.findByTestId('u4-outputs');
}

describe('outputs', () => {
  it('lists documents per stage with the three numbers and opens one as rendered markdown (AC3.2.1)', async () => {
    const area = await openDetail({ codeChanges: true });
    const counts = within(area).getByTestId('u4-output-counts').textContent ?? '';
    expect(counts).toContain('유닛 수1');
    expect(counts).toContain('경로 7개');
    expect(counts).toContain('문서 수4');
    expect(within(area).getAllByTestId('u4-output-doc')).toHaveLength(4);
    fireEvent.click(within(area).getAllByTestId('u4-output-open')[0]!);
    const panel = await screen.findByTestId('u4-output-panel');
    // The lazy markdown chunk's first transform can take over 1 s on a loaded full run (the U46
    // kitIn way, NFR9.403): an explicit wait, the assertions unchanged.
    const markdown = await within(panel).findByTestId('u4-markdown', {}, { timeout: 4000 });
    // The h1 of the document sits below the panel title (h3), and the table is a table.
    expect(markdown.querySelector('h3')?.textContent).toBe('요구사항');
    expect(markdown.querySelector('table td')?.textContent).toBe('FR1');
    expect(within(panel).getByTestId('u4-output-panel-path').textContent).toContain(
      'requirements.md',
    );
  });

  it("marks the documents of a stage that is awaiting approval (AC3.2.2) and shows 'no data' counts", async () => {
    const area = await openDetail();
    const group = within(area)
      .getAllByTestId('u4-output-group')
      .find((g) => g.getAttribute('data-stage') === 'requirements-analysis')!;
    expect(within(group).getByTestId('u4-output-awaiting').textContent).toContain('승인 대기');
    expect(within(area).getByTestId('u4-output-counts').textContent).toContain('정보 없음');
  });

  it('says so when the chosen stage has no outputs (AC3.2.3)', async () => {
    const area = await openDetail({ query: '?tab=outputs&stage=user-stories' });
    // U46 (BR461.1): the sentence is the empty-state kit's title now.
    expect(
      (await within(within(area).getByTestId('u4-outputs-empty')).findByTestId('empty-state-title'))
        .textContent,
    ).toBe('이 단계에는 산출물이 없습니다');
  });

  it('closes the panel with Esc and gives the focus back to [Open] (NFR7.10)', async () => {
    const area = await openDetail({ audit: fixture('ac-3-1-1.md') });
    const open = within(area).getAllByTestId('u4-output-open')[0]!;
    const button = open.tagName === 'BUTTON' ? open : (open.querySelector('button') ?? open);
    (button as HTMLElement).focus();
    fireEvent.click(button);
    const panel = await screen.findByTestId('u4-output-panel');
    await waitFor(() => expect(panel.contains(document.activeElement)).toBe(true));
    fireEvent.keyDown(panel, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByTestId('u4-output-panel')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(button));
  });
});
