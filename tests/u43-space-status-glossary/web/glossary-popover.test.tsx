// U43 GlossaryPopover (rules.md BR436.2, BR437.1; performance-design.md PD-4; reliability-design.md
// RD-3; security-design.md SD-5): the button is named "{name} 풀이" / "{name}: what it means"; the
// first opening shows "불러오는 중" and then the one line of the glossary in the screen language;
// a later opening (of this or another button) shows the line at once with one load in all; a
// failed load says so in the popover with [다시 시도], which loads again; two buttons of one term
// show the same text. The real Cloudscape Popover inside the app's providers; made-up names.
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  glossaryLoader,
  GlossaryPopover,
  resetGlossaryLoad,
} from '../../../src/web/app-shell/visual/GlossaryPopover.tsx';
import { GLOSSARY, type TermId } from '../../../src/shared/glossary/glossary.ts';
import { renderPart } from '../../u32-anomalies/web/helpers.tsx';

const line = (termId: string, lang: 'ko' | 'en') =>
  GLOSSARY.terms.find((t) => t.termId === termId)![lang];

beforeEach(() => resetGlossaryLoad());
afterEach(() => vi.restoreAllMocks());

describe('U43 GlossaryPopover (BR437.1)', () => {
  it('names the button after the visible name in both languages', () => {
    const view = renderPart(<GlossaryPopover termId="human-turn" name="사람 차례" />);
    expect(screen.getByRole('button', { name: '사람 차례 풀이' })).toBeTruthy();
    view.unmount();
    renderPart(<GlossaryPopover termId="human-turn" name="Human turn" />, { lang: 'en' });
    expect(screen.getByRole('button', { name: 'Human turn: what it means' })).toBeTruthy();
  });

  it('shows loading on the first opening, then the one line in the screen language', async () => {
    const user = userEvent.setup();
    // The chunk answers only when the test lets it, so the loading state is seen for sure.
    const real = glossaryLoader.load;
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    vi.spyOn(glossaryLoader, 'load').mockImplementation(() => gate.then(real));
    const view = renderPart(<GlossaryPopover termId="cost" name="비용 (추정)" />);
    await user.click(screen.getByRole('button', { name: '비용 (추정) 풀이' }));
    expect(screen.getByTestId('glossary-loading').textContent).toBe('불러오는 중');
    await act(async () => release());
    expect((await screen.findByTestId('glossary-text')).textContent).toBe(line('cost', 'ko'));
    view.unmount();
    renderPart(<GlossaryPopover termId="cost" name="Cost (estimated)" />, { lang: 'en' });
    await user.click(screen.getByRole('button', { name: 'Cost (estimated): what it means' }));
    expect(screen.getByTestId('glossary-text').textContent).toBe(line('cost', 'en'));
  });

  it('shows the line at once on later openings, with one load for every button (PD-4)', async () => {
    const user = userEvent.setup();
    const load = vi.spyOn(glossaryLoader, 'load');
    const view = renderPart(<GlossaryPopover termId="trace-rate" name="추적률" />);
    await user.click(screen.getByRole('button', { name: '추적률 풀이' }));
    await screen.findByTestId('glossary-text');
    view.unmount();
    // A new button (a new screen) opens at once: the loaded text is remembered per module.
    // Esc and the focus return are the e2e's, in a real browser.
    renderPart(
      <>
        <GlossaryPopover termId="trace-rate" name="추적률" />
        <GlossaryPopover termId="assurance" name="감사 가능성" />
      </>,
    );
    await user.click(screen.getByRole('button', { name: '추적률 풀이' }));
    expect(screen.queryByTestId('glossary-loading')).toBeNull();
    expect(screen.getByTestId('glossary-text').textContent).toBe(line('trace-rate', 'ko'));
    await user.click(screen.getByRole('button', { name: '감사 가능성 풀이' }));
    await waitFor(() =>
      expect(screen.getAllByTestId('glossary-text').map((n) => n.textContent)).toContain(
        line('assurance', 'ko'),
      ),
    );
    expect(screen.queryByTestId('glossary-loading')).toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('says a failed load in the popover and loads again on [다시 시도] (RD-3)', async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const real = glossaryLoader.load;
    const load = vi
      .spyOn(glossaryLoader, 'load')
      .mockImplementationOnce(() => Promise.reject(new TypeError('chunk failed')))
      .mockImplementation(real);
    renderPart(<GlossaryPopover termId="leverage" name="지렛대" />);
    await user.click(screen.getByRole('button', { name: '지렛대 풀이' }));
    const failed = await screen.findByTestId('glossary-failed');
    expect(failed.textContent).toContain('풀이를 불러오지 못했습니다');
    expect(warn).toHaveBeenCalledWith('u43-glossary-failed', 'TypeError');
    await act(async () => {
      await user.click(screen.getByTestId('glossary-retry'));
    });
    expect((await screen.findByTestId('glossary-text')).textContent).toBe(line('leverage', 'ko'));
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('gives two buttons of one term the same text (BR436.2)', async () => {
    const user = userEvent.setup();
    renderPart(
      <>
        <GlossaryPopover termId="cost" name="비용 (추정)" />
        <GlossaryPopover termId="cost" name="비용 합계" />
      </>,
    );
    await user.click(screen.getByRole('button', { name: '비용 (추정) 풀이' }));
    const one = (await screen.findByTestId('glossary-text')).textContent;
    await user.click(screen.getByRole('button', { name: '비용 합계 풀이' }));
    const texts = screen.getAllByTestId('glossary-text').map((n) => n.textContent);
    expect(texts.every((t) => t === one)).toBe(true);
    expect(one).toBe(line('cost', 'ko'));
  });

  it('says there is no line for an id the table does not hold (code review Minor 1)', async () => {
    const user = userEvent.setup();
    const unknown = 'wait-hours' as TermId;
    const view = renderPart(<GlossaryPopover termId={unknown} name="기다린 시간" />);
    await user.click(screen.getByRole('button', { name: '기다린 시간 풀이' }));
    expect((await screen.findByTestId('glossary-text')).textContent).toBe(
      '이 지표의 풀이가 아직 없습니다.',
    );
    view.unmount();
    renderPart(<GlossaryPopover termId={unknown} name="Wait" />, { lang: 'en' });
    await user.click(screen.getByRole('button', { name: 'Wait: what it means' }));
    expect(screen.getByTestId('glossary-text').textContent).toBe(
      'No explanation for this metric yet.',
    );
  });
});
