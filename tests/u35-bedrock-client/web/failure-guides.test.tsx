// U35 failure guides (BR357.2; AC3.6.1, AC3.6.2, AC4.3.4): the five codes keep their U33 lines and
// [다시 시도]; credentials adds the guide with a link to /settings; service-error adds the line
// about the permission, the model access and the Region; the other three add nothing. Made-up
// values.
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingFailureCode } from '../../../src/shared/contracts/index.ts';
import { apiGet } from '../../../src/web/api/client.ts';
import { BriefingCard } from '../../../src/web/u11-briefing/briefing/BriefingCard.tsx';
import { briefingGet, renderPart, SPACE, state } from '../../u33-briefing-thread/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});
beforeEach(() => {
  vi.mocked(apiGet).mockImplementation(briefingGet(() => state()) as typeof apiGet);
});
afterEach(() => vi.restoreAllMocks());

const failed = (code: BriefingFailureCode, lang: 'ko' | 'en' = 'ko') =>
  renderPart(
    <BriefingCard
      state={state({ state: 'failed', outcome: { code } })}
      scope={{ spaceKey: SPACE }}
      reloaded={false}
      postFailed={false}
      onCreate={() => undefined}
    />,
    { lang },
  );

describe('U35 failure guides (BR357.2)', () => {
  it('keeps the five lines and [다시 시도], with a guide only for credentials and service-error', () => {
    const guides: Record<BriefingFailureCode, string | null> = {
      refusal: null,
      timeout: null,
      'invalid-output': null,
      credentials: 'briefing-guide-credentials',
      'service-error': 'briefing-guide-service-error',
    };
    const rows = Object.entries(guides) as Array<[BriefingFailureCode, string | null]>;
    for (const [code, guide] of rows) {
      const { unmount } = failed(code);
      expect(screen.getByTestId(`briefing-failed-${code}`)).toBeTruthy();
      expect(screen.getByTestId('briefing-retry').textContent).toBe('다시 시도');
      const shown = ['briefing-guide-credentials', 'briefing-guide-service-error'].filter(
        (id) => screen.queryByTestId(id) !== null,
      );
      expect(shown).toEqual(guide === null ? [] : [guide]);
      unmount();
    }
  });

  it('links the credentials guide to the settings screen (AC4.3.4)', () => {
    failed('credentials');
    expect(screen.getByTestId('briefing-guide-credentials').textContent).toContain(
      '설정에서 프로필 이름을 확인하세요.',
    );
    const link = screen.getByTestId('briefing-settings-link');
    expect(link.getAttribute('href')).toBe('/settings');
    expect(link.textContent).toBe('설정 열기');
  });

  it('names the permission, the model access and the Region for a service error, in English too', () => {
    const { unmount } = failed('service-error');
    expect(screen.getByTestId('briefing-guide-service-error').textContent).toBe(
      '권한(bedrock:InvokeModel), 모델 id와 그 모델의 접근 허용, 리전도 확인하세요.',
    );
    unmount();
    failed('service-error', 'en');
    expect(screen.getByTestId('briefing-guide-service-error').textContent).toContain(
      'bedrock:InvokeModel',
    );
    expect(screen.getByTestId('briefing-guide-service-error').textContent).toContain('Region');
  });
});
