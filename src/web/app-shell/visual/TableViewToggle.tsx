// U38 TableViewToggle (BR387.1; C61; mockups Q4 A, interaction-spec "TableViewToggle", SG-36): the
// one "표로 보기" / "차트로 보기" switch between a chart and its table. One Cloudscape inline-link
// button whose text names the view it switches TO; because the text changes, no aria-pressed is
// added (pressed state plus a changing text would announce twice). aria-controls points at the
// switched region through nativeButtonAttributes (the button has no aria-controls prop). After a
// switch the focus stays on the button (it is the same element) and one polite live line names
// the view now shown, once. A caller with no data in either view does not draw the toggle; this
// unit only builds the part - U39-U42 put it in place. Text is React text only (NFR2.381).
import Button from '@cloudscape-design/components/button';
import { useState } from 'react';
import { useT } from '../messages.ts';
import './visual-kit.css';

export interface TableViewToggleProps {
  /** True while the table is shown (the button then offers the chart). */
  readonly showTable: boolean;
  readonly onToggle: () => void;
  /** The id of the region the toggle switches. */
  readonly controls: string;
  /**
   * U39 (review Minor 3): what the non-table view is - a chart (default, every earlier caller) or
   * cards (the dashboard hero); it names the button and the live line while the table shows.
   */
  readonly otherView?: 'chart' | 'cards';
}

export function TableViewToggle({
  showTable,
  onToggle,
  controls,
  otherView = 'chart',
}: TableViewToggleProps) {
  const t = useT();
  // Empty until the first switch, so the live line never speaks on the first draw.
  const [announce, setAnnounce] = useState('');
  const other = otherView === 'cards' ? 'Cards' : 'Chart';
  const toggle = () => {
    // The switch shows the other view: name that one.
    setAnnounce(
      t(showTable ? `u10.visual.tableView.now${other}` : 'u10.visual.tableView.nowTable'),
    );
    onToggle();
  };
  return (
    <span data-testid="table-view-toggle">
      <Button
        variant="inline-link"
        onClick={toggle}
        nativeButtonAttributes={{ 'aria-controls': controls }}
        data-testid="table-view-toggle-button"
      >
        {t(showTable ? `u10.visual.tableView.show${other}` : 'u10.visual.tableView.showTable')}
      </Button>
      <span
        className="atlas-visually-hidden"
        aria-live="polite"
        data-testid="table-view-toggle-live"
      >
        {announce}
      </span>
    </span>
  );
}
