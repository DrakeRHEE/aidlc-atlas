// U22 EmptyStateKit (BR202.1, BR202.2; AC10.1.2; NFR2.221, NFR8.221): the one shape of
// title + description + optional action, the ✓ confirmation tone with SR-readable words in
// Korean and English, and markup rendered as text only.
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyStateKit } from '../../../src/web/app-shell/visual/EmptyStateKit.tsx';
import { MARKUP, renderIn } from '../../u10-visual-kit/web/render.tsx';

describe('EmptyStateKit (BR202.1, BR202.2)', () => {
  it('draws title, description and the action button, and the action fires on click', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    renderIn(
      <EmptyStateKit
        title="아직 기록이 없습니다"
        description="조직을 고르면 기록이 보입니다"
        action={{ label: '조직 고르기', onClick }}
        positive={false}
      />,
    );
    expect(screen.getByTestId('empty-state-title').textContent).toBe('아직 기록이 없습니다');
    expect(screen.getByTestId('empty-state-description').textContent).toBe(
      '조직을 고르면 기록이 보입니다',
    );
    const action = screen.getByTestId('empty-state-action');
    expect(action.textContent).toBe('조직 고르기');
    await user.click(action);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('omits the button without an action (BR202.1)', () => {
    renderIn(<EmptyStateKit title="제목" description="설명" positive={false} />);
    expect(screen.queryByTestId('empty-state-action')).toBeNull();
    expect(screen.getByTestId('empty-state').getAttribute('data-positive')).toBe('false');
    expect(screen.queryByTestId('empty-state-check')).toBeNull();
  });

  it('gives a positive emptiness the ✓ tone: decorative icon + SR-readable words (AC10.1.2)', () => {
    renderIn(
      <EmptyStateKit
        title="모든 클론이 사람과 연결됐습니다"
        description="확인할 것이 없습니다"
        positive
      />,
    );
    const root = screen.getByTestId('empty-state');
    expect(root.getAttribute('data-positive')).toBe('true');
    const check = screen.getByTestId('empty-state-check');
    expect(check.getAttribute('aria-hidden')).toBe('true');
    expect(check.textContent).toContain('✓');
    expect(root.querySelector('.atlas-visually-hidden')!.textContent).toBe('좋은 소식');
  });

  it('reads the good-news words in English too (NFR8.221)', () => {
    renderIn(<EmptyStateKit title="All linked" description="Nothing to check" positive />, 'en');
    expect(
      screen.getByTestId('empty-state').querySelector('.atlas-visually-hidden')!.textContent,
    ).toBe('Good news');
  });

  it('renders markup in title and description as text only (NFR2.221)', () => {
    const { container } = renderIn(
      <EmptyStateKit title={MARKUP} description={MARKUP} positive={false} />,
    );
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByTestId('empty-state-title').textContent).toBe(MARKUP);
    expect(screen.getByTestId('empty-state-description').textContent).toBe(MARKUP);
  });
});
