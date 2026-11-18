// U36 consent modal (BR363.1-BR363.3; AC4.1.2, AC4.1.4; Q2 A): the four rows - what is sent, where
// it goes (the account is not checked), what is kept and the cost - with the two buttons; the three
// Region wordings by the model id; an empty profile says so and keeps [동의하고 켜기] off; Esc
// dismisses; every key pairs ko and en. Made-up values.
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConsentModal } from '../../../src/web/u11-briefing/settings/ConsentModal.tsx';
import { CONSENT_MESSAGES } from '../../../src/web/u11-briefing/settings/consent-messages.ts';
import { renderPart } from '../../u32-anomalies/web/helpers.tsx';

const recipient = {
  profileName: 'atlas-test',
  region: 'us-east-1',
  modelId: 'global.anthropic.claude-opus-5-5',
  modelName: 'Claude Opus 5.5',
};

function modal(r = recipient, lang: 'ko' | 'en' = 'ko') {
  const onAccept = vi.fn();
  const onDismiss = vi.fn();
  const view = renderPart(
    <ConsentModal
      visible
      recipient={r}
      periodLimit={20}
      saving={false}
      failed={false}
      onAccept={onAccept}
      onDismiss={onDismiss}
    />,
    { lang },
  );
  return { onAccept, onDismiss, unmount: view.unmount };
}

afterEach(() => cleanup());

describe('U36 consent modal (BR363.3)', () => {
  it('shows the four rows, the unchecked account and the two buttons', () => {
    const { onAccept } = modal();
    const rows = within(screen.getByTestId('briefing-consent-rows')).getAllByRole('row');
    expect(rows.map((r) => r.querySelector('th')?.textContent)).toEqual([
      '보내는 것',
      '받는 곳',
      '남는 것',
      '비용',
    ]);
    expect(rows[0]!.textContent).toContain('실명은 보내지 않고');
    expect(screen.getByTestId('briefing-consent-account').textContent).toBe(
      '프로필 atlas-test이 가리키는 AWS 계정 — 앱은 계정 번호를 확인하지 않습니다',
    );
    expect(rows[1]!.textContent).toContain('Claude Opus 5.5 (global.anthropic.claude-opus-5-5)');
    expect(rows[3]!.textContent).toContain('기간마다 20회까지');
    fireEvent.click(screen.getByTestId('briefing-consent-accept'));
    expect(onAccept).toHaveBeenCalledTimes(1);
  });

  it('words the three routings: global, a geography prefix and one Region (BR363.1)', () => {
    const cases = [
      ['global.anthropic.claude-opus-5-5', 'global', '다른 리전에서 처리할 수 있습니다'],
      ['us.anthropic.claude-opus-5-5', 'geography', '그 지역(us) 안의 여러 리전'],
      ['anthropic.claude-opus-5-5', 'single', 'us-east-1에서 처리합니다'],
    ] as const;
    for (const [modelId, routing, text] of cases) {
      const { unmount } = modal({ ...recipient, modelId });
      const line = screen.getByTestId('briefing-consent-region');
      expect([line.dataset.routing, line.textContent?.includes(text)]).toEqual([routing, true]);
      unmount();
    }
  });

  it('says an empty profile and keeps [동의하고 켜기] off (BR363.2)', () => {
    modal({ ...recipient, profileName: '' });
    expect(screen.getByTestId('briefing-consent-account').textContent).toBe(
      '프로필이 비어 있습니다 — 먼저 프로필 이름을 넣어 주세요',
    );
    expect(screen.getByTestId('briefing-consent-accept').hasAttribute('disabled')).toBe(true);
  });

  it('dismisses on Esc, speaks English, and pairs every key', () => {
    const { onDismiss } = modal(recipient, 'en');
    expect(screen.getByText('Check this before you turn briefings on')).toBeTruthy();
    fireEvent.keyDown(screen.getByTestId('briefing-consent-rows'), { key: 'Escape', keyCode: 27 });
    expect(onDismiss).toHaveBeenCalled();
    expect(Object.keys(CONSENT_MESSAGES.en).sort()).toEqual(
      Object.keys(CONSENT_MESSAGES.ko).sort(),
    );
    expect(Object.values(CONSENT_MESSAGES.en).filter((v) => v === '')).toEqual([]);
  });
});
