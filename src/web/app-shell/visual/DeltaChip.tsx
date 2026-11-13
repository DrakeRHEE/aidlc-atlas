// U22 C43 DeltaChip (BR201.1-BR201.5; AC5.1.1-AC5.1.3, AC5.2.1; NFR2.221, NFR3.221,
// NFR3.222): one chip shape for every period-over-period change. All display logic lives in
// delta-format.ts - this file only draws its result. The ▲▼— symbol is aria-hidden
// decoration and the state words are always in the accessible text (SR-only beside a
// percent), so no meaning rides on colour or symbol alone (BR201.4, NFR3). Colours are the
// three delta var() references only (BR204.1). A long note never wraps the chip: it sits in
// an info-icon Cloudscape Popover with Cloudscape's own focus handling - Enter/Space open,
// Esc closes, focus stays on the trigger (BR201.5, AC5.1.2, NFR3.222). Every string renders
// as React text children only (NFR2.221).
// U25 (BR235.4): a percentage-point figure goes into its message template ("+2.3%p" / "+2.3 pp").
// U38 (BR386.3, BR386.4; SG-20, SG-21): the chip is tinted (the delta tint behind its tint text
// colour, no border) and its figure carries no sign. A big change shows its words ("▲ 크게
// 늘어남") and its signed exact value in the same info-icon popover as the note: the exact line
// first, then the note line when there is one. The period label stays last.
import Button from '@cloudscape-design/components/button';
import Popover from '@cloudscape-design/components/popover';
import { useT } from '../messages.ts';
import { semanticColor } from './colors.ts';
import { deltaDisplay, type Delta } from './delta-format.ts';
import './visual-kit.css';

export interface DeltaChipProps {
  /** The server-judged delta, displayed as given - the chip never re-judges (BR201.1). */
  readonly delta: Delta;
  /** e.g. "전주"; drawn in parentheses after the words. */
  readonly periodLabel?: string;
  /** The note the screen resolved from delta.noteKey; opens in the info-icon popover. */
  readonly noteText?: string;
}

export function DeltaChip(props: DeltaChipProps) {
  const t = useT();
  const display = deltaDisplay(props.delta);
  const color = semanticColor(display.meaning);
  const stateWords = t(display.stateKey);
  const hasPopover = Boolean(props.noteText) || display.exactText !== null;
  return (
    <span className="atlas-delta" data-testid="delta-chip" data-state={props.delta.state}>
      <span
        className="atlas-delta__chip"
        data-testid="delta-chip-body"
        data-meaning={display.meaning}
        style={{ color: color.tintText, backgroundColor: color.tint }}
      >
        <span aria-hidden="true">{display.symbol}</span>
        {display.pctText !== null && (
          <span className="atlas-number" data-testid="delta-chip-pct">
            {display.pctTemplateKey === null
              ? display.pctText
              : t(display.pctTemplateKey, { value: display.pctText })}
          </span>
        )}
        <span
          className={display.stateTextVisible ? undefined : 'atlas-visually-hidden'}
          data-testid="delta-chip-state"
        >
          {stateWords}
        </span>
        {props.periodLabel && <span data-testid="delta-chip-period">({props.periodLabel})</span>}
      </span>
      {hasPopover && (
        <Popover
          triggerType="custom"
          dismissButton={false}
          size="medium"
          content={
            <div data-testid="delta-chip-popover">
              {display.exactText !== null && (
                <div className="atlas-number" data-testid="delta-chip-exact">
                  {t('u10.visual.delta.exact', { value: display.exactText })}
                </div>
              )}
              {props.noteText && <div data-testid="delta-chip-note">{props.noteText}</div>}
            </div>
          }
        >
          <Button
            variant="inline-icon"
            iconName="status-info"
            ariaLabel={t('u10.visual.delta.noteLabel')}
            data-testid="delta-chip-note-trigger"
          />
        </Popover>
      )}
    </span>
  );
}
