// U41 decision mark letters (BR417.1, NFR3.414): the letter in a decision mark takes the colour
// mark-text.ts picks for its lane colour and the screen theme - light outside a ShellProvider
// (the earlier graph tests draw it that way), light and dark inside one - and an automatic
// mark keeps its own letter colour. Made-up records (the U4 fixtures).
import { screen, waitFor } from '@testing-library/react';
import { useEffect, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../src/web/api/client.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider, useShell } from '../../../src/web/app-shell/shell-context.tsx';
import {
  DetailContext,
  type DetailData,
} from '../../../src/web/u4-decisions-time/detail-context.tsx';
import { DecisionGraph } from '../../../src/web/u4-decisions-time/graph/DecisionGraph.tsx';
import {
  MARK_TEXT_TONE,
  markTextFill,
} from '../../../src/web/u4-decisions-time/graph/mark-text.ts';
import { renderWithCatalog } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { CLONE_KIM, detailOf, fixture, timelineOf } from '../../u4-decisions-time/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

beforeEach(() => {
  // The shell's /status never answers here (the graph does not need it).
  vi.mocked(apiGet).mockImplementation(() => new Promise(() => undefined));
});

const OUTLINE = 'var(--atlas-g-mark-outline)';
const INK = 'var(--atlas-g-mark-text-on-auto)';

function Theme({ dark, children }: { dark: boolean; children: ReactNode }) {
  const { setTheme } = useShell();
  useEffect(() => setTheme(dark ? 'dark' : 'light'), [dark, setTheme]);
  return children;
}

async function personData(): Promise<DetailData> {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('per-question-summary.md') } });
  // One person decision mark, drawn on its own (no cluster).
  const e = t.events.find((x) => x.letter !== null && x.subkind !== 'autonomous')!;
  return detailOf(t, { events: [e] });
}

const letterFill = () =>
  (screen.getAllByTestId('u4-graph-point')[0]!.querySelector('text') as SVGTextElement).style.fill;

describe('U41 decision mark letter colour', () => {
  it('uses the light table outside a ShellProvider (person lane 1: the white outline)', async () => {
    renderWithCatalog(
      <DetailContext.Provider value={await personData()}>
        <DecisionGraph />
      </DetailContext.Provider>,
    );
    expect(letterFill()).toBe(OUTLINE);
    expect(markTextFill('light', 0)).toBe(OUTLINE);
  });

  it('follows the shell theme: the white outline in light, the dark letter in dark', async () => {
    const data = await personData();
    const draw = (dark: boolean) =>
      renderWithCatalog(
        <ShellProvider registrations={loadRegistrations()} lang="ko" onLangChange={() => {}}>
          <Theme dark={dark}>
            <DetailContext.Provider value={data}>
              <DecisionGraph />
            </DetailContext.Provider>
          </Theme>
        </ShellProvider>,
      );
    const light = draw(false);
    expect(letterFill()).toBe(OUTLINE);
    light.unmount();
    draw(true);
    await waitFor(() => expect(letterFill()).toBe(INK));
  });

  it('picks the grey lane and out-of-range lanes from the auto column, per theme', () => {
    expect([null, undefined, 8, -1, 1.5].map((i) => markTextFill('light', i))).toEqual([
      INK,
      INK,
      INK,
      INK,
      INK,
    ]);
    // Person lane 5 is the one lane that takes the white letter in dark.
    expect(markTextFill('dark', 4)).toBe(OUTLINE);
    expect(MARK_TEXT_TONE.dark.filter((tone) => tone === 'outline')).toHaveLength(1);
  });
});
