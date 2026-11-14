// U46 explorer empty states (US12.1 AC12.1.1; BR461.1, BR462.1; S3, S6; NFR3.463): the intent
// list keeps choosing between its two sentences (a team, or any other scope) and draws the U22
// kit; no sample records draws its own place, and since the kit's title is no heading the page
// keeps exactly one h1 (its PageHeader) and the old h2 is gone. Made-up explorer data.
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../src/web/api/client.ts';
import {
  demoData,
  fakeApi,
  type FakeData,
} from '../../u1-walking-skeleton/web/helpers/fake-api.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

function install(data: FakeData) {
  vi.mocked(apiGet).mockImplementation(fakeApi(data).apiGet as typeof apiGet);
}
beforeEach(() => install(demoData()));

/** The kit inside a place's test id, once the lazy chunk is in. */
async function kitIn(testId: string) {
  return within(await screen.findByTestId(testId, {}, { timeout: 5000 })).findByTestId(
    'empty-state',
    {},
    { timeout: 5000 },
  );
}

const titleOf = (kit: HTMLElement) => within(kit).getByTestId('empty-state-title').textContent;
const descriptionOf = (kit: HTMLElement) =>
  within(kit).getByTestId('empty-state-description').textContent;

describe('U46 explorer empty states (AC12.1.1)', () => {
  it('draws an empty team intent list as the kit with the team sentence', async () => {
    const data = demoData();
    const experiments = data.spaces.find((s) => s.name === 'experiments')!;
    expect(data.intents.some((i) => i.spaceKey === experiments.spaceKey)).toBe(false);
    install(data);
    renderApp(`/explore?spaceKey=${encodeURIComponent(experiments.spaceKey)}`);
    const kit = await kitIn('intent-list-empty');
    expect(titleOf(kit)).toBe('이 팀에는 아직 인텐트가 없습니다');
    expect(descriptionOf(kit)).toBe('트리에서 다른 팀이나 프로젝트를 고르면 인텐트가 보입니다');
  });

  it('draws an empty list of any other scope with the general sentence', async () => {
    install({ ...demoData(), intents: [] });
    renderApp('/explore');
    const kit = await kitIn('intent-list-empty');
    expect(titleOf(kit)).toBe('표시할 인텐트가 없습니다');
    expect(descriptionOf(kit)).toBe('트리에서 다른 팀이나 프로젝트를 고르면 인텐트가 보입니다');
  });

  it('draws no sample records as the kit, with no list', async () => {
    install({ ...demoData(), orgs: [], intents: [] });
    renderApp();
    const kit = await kitIn('explorer-no-demo');
    expect(titleOf(kit)).toBe('샘플 기록을 찾지 못했습니다');
    expect(descriptionOf(kit)).toBe('설정에서 데이터 모드와 출처를 확인하세요');
    expect(screen.queryByTestId('intent-list')).toBeNull();
  });

  it('keeps one h1 and no heading inside the no-records place (S6)', async () => {
    install({ ...demoData(), orgs: [], intents: [] });
    renderApp();
    const kit = await kitIn('explorer-no-demo');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(within(screen.getByTestId('explorer-no-demo')).queryAllByRole('heading')).toHaveLength(
      0,
    );
    expect(within(kit).getByTestId('empty-state-title').tagName).toBe('SPAN');
  });
});
