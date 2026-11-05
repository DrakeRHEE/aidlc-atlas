// U10 C25 TraceGauge (BR82.3, NFR3.3; interaction-spec.md TraceGauge): a half-circle gauge
// that is a meter with a name and values - role="meter", aria-labelledby the title, valuemin 0,
// valuemax = denominator, valuenow = numerator, valuetext "7개 중 6개 코드·시험 연결". With
// denominator 0 there is no meter, only "판정 대상 없음". Not a focus stop. Colours are var()
// references only; text is React text only (NFR2.3).
import { useId } from 'react';
import { useT } from '../messages.ts';
import { semanticColor } from './colors.ts';
import './visual-kit.css';

export interface TraceGaugeProps {
  /** e.g. "상위 FR". */
  readonly title: string;
  readonly numerator: number;
  readonly denominator: number;
  /** e.g. "코드·시험 연결" / "시험 판정". */
  readonly caption: string;
}

/** Arc from the left end to the right end of a half circle (pathLength 100). */
const ARC = 'M 10 50 A 40 40 0 0 1 90 50';

export function TraceGauge(props: TraceGaugeProps) {
  const t = useT();
  const titleId = useId();
  const denominator = Number.isFinite(props.denominator) ? Math.max(0, props.denominator) : 0;
  const numerator = Math.min(denominator, Math.max(0, Number(props.numerator) || 0));
  const title = (
    <span id={titleId} data-testid="trace-gauge-title">
      {props.title}
    </span>
  );
  if (denominator === 0) {
    return (
      <div className="atlas-gauge" data-testid="trace-gauge">
        {title}
        <span data-testid="trace-gauge-empty">{t('u10.visual.gauge.empty')}</span>
      </div>
    );
  }
  const share = (numerator / denominator) * 100;
  const valueText = t('u10.visual.gauge.valueText', {
    numerator,
    denominator,
    caption: props.caption,
  });
  return (
    <div className="atlas-gauge" data-testid="trace-gauge">
      {title}
      <div
        role="meter"
        aria-labelledby={titleId}
        aria-valuemin={0}
        aria-valuemax={denominator}
        aria-valuenow={numerator}
        aria-valuetext={valueText}
        data-testid="trace-gauge-meter"
      >
        <svg className="atlas-gauge__svg" viewBox="0 0 100 56" aria-hidden="true">
          <path
            d={ARC}
            pathLength={100}
            fill="none"
            strokeWidth={10}
            style={{ stroke: semanticColor('neutral').graphic }}
          />
          <path
            d={ARC}
            pathLength={100}
            fill="none"
            strokeWidth={10}
            strokeDasharray={`${share} 100`}
            style={{ stroke: semanticColor('trace.linked').graphic }}
            data-testid="trace-gauge-fill"
          />
        </svg>
        <span className="atlas-number" data-testid="trace-gauge-value">
          {`${numerator} / ${denominator}`}
        </span>
      </div>
      <span>{props.caption}</span>
    </div>
  );
}
