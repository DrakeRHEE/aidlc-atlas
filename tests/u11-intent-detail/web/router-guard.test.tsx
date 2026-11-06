// U11 router guard and replaceLocation (security-design.md section 1, BR84.1, NFR2.11):
// navigate and replaceLocation take only in-app paths of this origin and ignore anything else
// without throwing; replaceLocation replaces the history entry and redraws its subscribers.
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  isAppPath,
  navigate,
  replaceLocation,
  useLocationState,
} from '../../../src/web/app-shell/router.ts';

const here = () => window.location.pathname + window.location.search;

function Where() {
  const { pathname, params } = useLocationState();
  return <span data-testid="where">{`${pathname}?${params.toString()}`}</span>;
}

beforeEach(() => {
  window.history.replaceState(null, '', '/intents/k?tab=summary');
});

describe('router guard (NFR2.11)', () => {
  it("ignores protocol-relative '//evil' and '/\\evil' addresses without throwing", () => {
    for (const href of ['//evil.example/x', '/\\evil.example/x']) {
      expect(isAppPath(href)).toBe(false);
      expect(() => navigate(href)).not.toThrow();
      expect(() => replaceLocation(href)).not.toThrow();
    }
    expect(here()).toBe('/intents/k?tab=summary');
  });

  it('ignores absolute and non-path addresses of any origin', () => {
    const before = window.history.length;
    for (const href of ['https://evil.example/x', 'javascript:alert(1)', 'intents/k', '']) {
      expect(isAppPath(href)).toBe(false);
      navigate(href);
      replaceLocation(href);
    }
    expect(here()).toBe('/intents/k?tab=summary');
    expect(window.history.length).toBe(before);
  });

  it('lets in-app paths through, as before (navigate adds a history entry)', () => {
    const before = window.history.length;
    expect(isAppPath('/intents/a%2Fb?tab=decisions&focus=first-A')).toBe(true);
    navigate('/intents/a%2Fb?tab=decisions');
    expect(here()).toBe('/intents/a%2Fb?tab=decisions');
    expect(window.history.length).toBe(before + 1);
  });

  it('replaces the entry instead of adding one (tab changes do not stack history)', () => {
    const before = window.history.length;
    replaceLocation('/intents/k?tab=timeline');
    replaceLocation('/intents/k?tab=outputs');
    expect(here()).toBe('/intents/k?tab=outputs');
    expect(window.history.length).toBe(before);
  });

  it('tells the subscribers after a replace, so the screen redraws', () => {
    render(<Where />);
    expect(screen.getByTestId('where').textContent).toBe('/intents/k?tab=summary');
    act(() => replaceLocation('/intents/k?tab=decisions&focus=first-A'));
    expect(screen.getByTestId('where').textContent).toBe('/intents/k?tab=decisions&focus=first-A');
  });
});
