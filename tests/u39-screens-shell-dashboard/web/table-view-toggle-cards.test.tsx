// U39 review Minor 3 (requester A): the U38 TableViewToggle's new optional `otherView`. Without it
// the toggle names the chart exactly as before; with 'cards' (the dashboard hero) it offers
// "카드로 보기" / "View as cards" while the table shows and its live line says "카드로 바뀜" /
// "Now showing cards". U38's own tests stay as they are.
import { fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { TableViewToggle } from '../../../src/web/app-shell/visual/TableViewToggle.tsx';
import { renderInShell } from '../../u12-dashboard-hero/web/helpers.tsx';

function Harness(props: { readonly otherView?: 'chart' | 'cards' }) {
  const [showTable, setShowTable] = useState(false);
  return (
    <TableViewToggle
      showTable={showTable}
      onToggle={() => setShowTable((v) => !v)}
      controls="region"
      {...(props.otherView ? { otherView: props.otherView } : {})}
    />
  );
}

const button = () => screen.getByTestId('table-view-toggle-button');
const live = () => screen.getByTestId('table-view-toggle-live').textContent;

describe('U39 TableViewToggle otherView (review Minor 3)', () => {
  it('keeps the chart wording without the prop (every earlier caller)', () => {
    renderInShell(<Harness />);
    expect(button().textContent).toBe('표로 보기');
    fireEvent.click(button());
    expect(button().textContent).toBe('차트로 보기');
    fireEvent.click(button());
    expect(live()).toBe('차트로 바뀜');
  });

  it('names the cards in Korean with otherView="cards"', () => {
    renderInShell(<Harness otherView="cards" />);
    expect(button().textContent).toBe('표로 보기');
    fireEvent.click(button());
    expect(live()).toBe('표로 바뀜');
    expect(button().textContent).toBe('카드로 보기');
    fireEvent.click(button());
    expect(live()).toBe('카드로 바뀜');
    expect(button().getAttribute('aria-controls')).toBe('region');
  });

  it('names the cards in English with otherView="cards"', () => {
    renderInShell(<Harness otherView="cards" />, 'en');
    fireEvent.click(button());
    expect(button().textContent).toBe('View as cards');
    fireEvent.click(button());
    expect(live()).toBe('Now showing cards');
    expect(button().textContent).toBe('Show as table');
  });
});
