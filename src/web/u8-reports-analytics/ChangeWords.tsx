// U25 report change words (BR233.2, BR233.4; frontend-components.md section 2.4): the earlier
// words a report card keeps when no chip can be drawn ("—", "직전 자료 없음"), in the secondary
// line's own small text, with the cost card's unpriced note behind the same info-icon popover
// the DeltaChip uses (Cloudscape Popover + inline-icon Button: Enter / Space open, Esc closes,
// focus stays on the icon). No colour of its own (BR235.3); text children only (NFR2.251).
// In the lazy `report-charts` chunk.
import Button from '@cloudscape-design/components/button';
import Popover from '@cloudscape-design/components/popover';
import { useT } from '../app-shell/messages.ts';

export interface ChangeWordsProps {
  /** The words as drawn. */
  readonly words: string;
  /** The cost card's unpriced note; no icon without it. */
  readonly noteText?: string;
}

export function ChangeWords({ words, noteText }: ChangeWordsProps) {
  const t = useT();
  return (
    <span className="atlas-delta" data-testid="u8-trend-words">
      <span data-testid="u8-trend-words-text">{words}</span>
      {noteText && (
        <Popover
          triggerType="custom"
          dismissButton={false}
          size="medium"
          content={<span data-testid="u8-trend-words-note">{noteText}</span>}
        >
          <Button
            variant="inline-icon"
            iconName="status-info"
            ariaLabel={t('u8.trend.noteLabel')}
            data-testid="u8-trend-words-note-trigger"
          />
        </Popover>
      )}
    </span>
  );
}
