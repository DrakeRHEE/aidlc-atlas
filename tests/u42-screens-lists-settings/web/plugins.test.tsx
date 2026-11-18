// U42 plugin screen (BR422.1-BR422.3; AC9.10.1-AC9.10.3; NFR2.423, NFR3.423; SD-4): the AI-DLC
// cards are the full-page variant (the h2 head 'AI-DLC 플러그인 (3)' is the cards' own title,
// no container head box), every contribution is the tinted neutral badge with its words, the
// project card's version badge is the tinted info tint (newest) or the warning tint (older),
// and record text with tags stays text. Made-up data from the U6 fakes.
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import { ProjectVersions } from '../../../src/web/u6-governance/slots/GovernanceSlots.tsx';
import { renderApp, renderWithCatalog } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import {
  demoAidlcCatalog,
  makeU6Fake,
  ORDERS,
  u6Handlers,
  type FakeU6,
} from '../../u6-governance/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

function install(f: FakeU6) {
  const handlers = u6Handlers(f);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}
beforeEach(() => install(makeU6Fake()));

// The lazy tab chunk's first transform can take a moment on a loaded runner (U16 precedent).
const FIRST_LOAD_MS = 15_000;
const cardsOf = () => screen.findByTestId('u6-aidlc-cards', {}, { timeout: FIRST_LOAD_MS });

describe('U42 AI-DLC plugin cards (BR422.1, BR422.2)', () => {
  it('draws the cards as the full-page variant with one h2 head', async () => {
    renderApp('/plugins');
    const cards = await cardsOf();
    expect(cards.querySelector('[class*="header-variant-full-page"]')).not.toBeNull();
    expect(cards.querySelector('[class*="header-variant-cards"]')).toBeNull();
    const heads = within(cards).getAllByRole('heading', { level: 2 });
    expect(heads).toHaveLength(1);
    expect(heads[0]!.textContent).toBe('AI-DLC 플러그인 (3)');
  });

  it('shows every contribution as the tinted neutral badge with the same words', async () => {
    renderApp('/plugins');
    const badges = within(await cardsOf()).getAllByTestId('u6-aidlc-card-contribution');
    expect(badges.map((b) => b.textContent)).toEqual([
      '오버레이',
      '단계',
      '에이전트',
      '센서',
      '지식',
    ]);
    for (const badge of badges) {
      expect(badge.dataset.weight).toBe('tinted');
      expect(badge.dataset.meaning).toBe('neutral');
      expect(badge.className).toContain('atlas-badge--tinted');
    }
  });

  it('keeps a name and a contribution with tags as text (NFR2.423)', async () => {
    const fake = makeU6Fake();
    const catalog = demoAidlcCatalog();
    fake.aidlcCatalog = {
      ...catalog,
      plugins: [{ ...catalog.plugins[1]!, name: '<b>x</b>', folderName: '<b>x</b>' }],
    };
    install(fake);
    renderApp('/plugins');
    const cards = await cardsOf();
    expect(within(cards).getByTestId('u6-aidlc-card-name').textContent).toBe('<b>x</b> 0.2.0');
    expect(cards.querySelectorAll('b')).toHaveLength(0);
  });
});

describe('U42 project card version badge (BR422.3)', () => {
  it('uses the info tint for the newest and the warning tint for an older version', async () => {
    const fake = makeU6Fake();
    const newest = fake.projectVersions[ORDERS]![0]!;
    fake.projectVersions[ORDERS] = [
      newest,
      {
        ...newest,
        harness: 'kiro',
        harnessDir: '.kiro',
        frameworkVersion: '2.10.0',
        isOlder: true,
      },
    ];
    install(fake);
    renderWithCatalog(
      <ShellProvider registrations={loadRegistrations()} lang="ko" onLangChange={() => undefined}>
        <ProjectVersions slotId="project.summary.versions" context={{ projectKey: ORDERS }} />
      </ShellProvider>,
    );
    await waitFor(() => expect(screen.getAllByTestId('u6-slot-version-tint')).toHaveLength(2));
    const [info, warning] = screen.getAllByTestId('u6-slot-version-tint');
    expect(info!.dataset.weight).toBe('tinted');
    expect(info!.dataset.meaning).toBe('trace.in-progress');
    expect(info!.textContent).toBe('2.11.2 (Claude Code)');
    expect(warning!.dataset.meaning).toBe('trace.unknown');
    expect(warning!.textContent).toContain('2.10.0');
    expect(screen.getByTestId('u6-slot-version-older').textContent).toContain('2.11.2');
  });
});
