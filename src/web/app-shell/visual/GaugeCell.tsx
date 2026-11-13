// U38 GaugeCell (BR384.5; AC6.4.3; SG-27; frontend-components.md section 7): a table cell gauge -
// an 80 x 6 px bar (neutral track, trace.linked graphic fill) and "26/27 · 96%" on ONE line. It
// replaces the trace list's Cloudscape ProgressBar, whose figure fell to a second line. The
// element is a named meter (role="meter", aria-label = the column name and the row's intent,
// the same words the ProgressBar's ariaLabel had; aria-valuenow / min / max and the cell text
// as aria-valuetext), because a meter without a name is an axe violation (NFR3.385). Without a
// denominator there is no bar: the cell is the empty mark. The half-circle TraceGauge of the
// trace tab is a different part and is unchanged. Text is React text only (NFR2.381).
import { gaugeAria } from './gauge-text.ts';
import { EmptyCell } from './NumberCell.tsx';
import './visual-kit.css';

export interface GaugeCellProps {
  readonly numerator: number;
  readonly denominator: number;
  /** The meter's name, e.g. "NFR Met 결제 수단 확장". */
  readonly label: string;
}

export function GaugeCell({ numerator, denominator, label }: GaugeCellProps) {
  const aria = gaugeAria(numerator, denominator);
  if (aria === null) return <EmptyCell />;
  return (
    <span
      className="atlas-gauge-cell"
      role="meter"
      aria-label={label}
      aria-valuenow={aria.now}
      aria-valuemin={aria.min}
      aria-valuemax={aria.max}
      aria-valuetext={aria.text}
      data-testid="gauge-cell"
    >
      <span className="atlas-gauge-cell__track" aria-hidden="true">
        <span
          className="atlas-gauge-cell__fill"
          style={{ inlineSize: `${aria.now}%` }}
          data-testid="gauge-cell-fill"
        />
      </span>
      <span className="atlas-number" aria-hidden="true" data-testid="gauge-cell-text">
        {aria.text}
      </span>
    </span>
  );
}
