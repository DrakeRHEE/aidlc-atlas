// U24 lead sentence place dashboard.lead (BR221.1-BR221.3, BR227.1; US3; AC3.1.x, AC3.2.x,
// AC3.3.1): one automatic sentence above the dashboard, a template of the C40 lead fragments
// (lead-template.ts) with the key figures in <strong>. Loading keeps one line; a failed request
// or a sentence with no fragment left draws nothing (the block is left out, AC3.2.5) - the rest
// of the dashboard is untouched. The same path in sample and real mode (BR227.2).
import Box from '@cloudscape-design/components/box';
import { Fragment } from 'react';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { PlaceSkeleton } from './boundary.tsx';
import { leadSentence } from './lead-template.ts';
import { useValueInsights } from './use-value-insights.ts';

export function LeadSentence(_props: SlotProps) {
  const t = useT();
  const { lang } = useShell();
  const state = useValueInsights(null);
  if (state.status === 'loading') return <PlaceSkeleton kind="line" />;
  if (state.status === 'error') return null;
  const pieces = leadSentence(state.data.lead, state.data.assurance, t, lang);
  if (pieces.length === 0) return null;
  return (
    <div data-testid="u10-lead">
      <Box variant="p" fontSize="heading-s">
        {pieces.map((piece, index) =>
          piece.strong ? (
            <strong key={index}>{piece.text}</strong>
          ) : (
            <Fragment key={index}>{piece.text}</Fragment>
          ),
        )}
      </Box>
    </div>
  );
}
