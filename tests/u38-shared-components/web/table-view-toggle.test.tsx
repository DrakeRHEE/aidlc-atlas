// U38 TableViewToggle (BR387.1; C61; NFR3.384; security-design.md S10a): the text names the view
// it switches to (no aria-pressed), Enter and Space switch it, the focus stays on the button,
// aria-controls names the region, and one polite live line says the new view after a switch only.
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { TableViewToggle } from '../../../src/web/app-shell/visual/index.ts';
import { renderIn } from '../../u10-visual-kit/web/render.tsx';

function Harness() {
  const [showTable, setShowTable] = useState(false);
  return (
    <>
      <TableViewToggle
        showTable={showTable}
        onToggle={() => setShowTable((v) => !v)}
        controls="hero-view"
      />
      <div id="hero-view" data-testid="view">
        {showTable ? 'table' : 'chart'}
      </div>
    </>
  );
}

const button = () => screen.getByTestId('table-view-toggle-button');
const live = () => screen.getByTestId('table-view-toggle-live');

describe('TableViewToggle (BR387.1)', () => {
  it('offers "표로 보기" first, with aria-controls and no aria-pressed', () => {
    renderIn(<Harness />);
    expect(button().textContent).toBe('표로 보기');
    expect(button().getAttribute('aria-controls')).toBe('hero-view');
    expect(button().hasAttribute('aria-pressed')).toBe(false);
    expect(live().textContent).toBe('');
  });

  it('switches with Enter, keeps the focus and says the new view once', async () => {
    const user = userEvent.setup();
    renderIn(<Harness />);
    await user.tab();
    expect(document.activeElement).toBe(button());
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('view').textContent).toBe('table');
    expect(button().textContent).toBe('차트로 보기');
    expect(document.activeElement).toBe(button());
    expect(live().textContent).toBe('표로 바뀜');
    expect(live().getAttribute('aria-live')).toBe('polite');
  });

  it('switches back with Space', async () => {
    const user = userEvent.setup();
    renderIn(<Harness />);
    await user.tab();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(screen.getByTestId('view').textContent).toBe('chart');
    expect(button().textContent).toBe('표로 보기');
    expect(live().textContent).toBe('차트로 바뀜');
  });

  it('speaks English', async () => {
    const user = userEvent.setup();
    renderIn(<Harness />, 'en');
    expect(button().textContent).toBe('Show as table');
    await user.click(button());
    expect(button().textContent).toBe('Show as chart');
    expect(live().textContent).toBe('Now showing the table');
  });

  it('is a single inline-link button', () => {
    renderIn(<Harness />);
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: '표로 보기' })).toBe(button());
  });
});
