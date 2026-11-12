// An amount with its estimate mark (BR41.2, NFR7.12): '$6.28*' on screen, followed by the
// visually hidden words '(추정치)' so a screen reader says "estimate" (an aria-label on a
// role-less span may be ignored, reliability-design.md). Text only.
import type { CSSProperties } from 'react';
import { useT } from '../app-shell/messages.ts';
import { estimateText } from './format.ts';

/**
 * Off-screen but read by assistive technology. U37 (BR372.1, functional-spec.md 3.1): clipped
 * with clip-path only - no -1px margin.
 */
export const VISUALLY_HIDDEN: CSSProperties = {
  position: 'absolute',
  inlineSize: '1px',
  blockSize: '1px',
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  padding: 0,
  border: 0,
};

export function EstimateAmount(props: { usd: string; testId?: string }) {
  const t = useT();
  return (
    <span data-testid={props.testId}>
      {`${estimateText(props.usd)} `}
      <span style={VISUALLY_HIDDEN}>{t('u5.estimateMark')}</span>
    </span>
  );
}
