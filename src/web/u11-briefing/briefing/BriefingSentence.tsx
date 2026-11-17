// U33 one briefing sentence (BR339.2; frontend-components.md sections 3-4; security-design.md SC-9):
// the sentence text and an [근거] button that opens and closes its evidence list - each cited
// fact's name, value, unit and source. The button is a real button (Enter and Space work), says
// whether it is open (aria-expanded) and is named with the sentence's place ("안건 2의 근거"),
// so each one sounds different. Every text - the model's sentence and the fact labels too - is
// a React text child; nothing is parsed as markup.
// U43 (BR438.3, BR437.2): a row whose fact has a glossary term (the answer's termId) shows the
// explanation button right after the source name - the same text as everywhere else (BR436.2).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import { useState } from 'react';
import type {
  BriefingEvidence,
  BriefingSentence as Sentence,
} from '../../../shared/contracts/index.ts';
import type { TermId } from '../../../shared/glossary/glossary.ts';
import { GlossaryPopover } from '../../app-shell/visual/index.ts';
import { hasBriefingMessage, useBriefingT } from './briefing-messages.ts';

const P = 'u11.briefing.';

/** The fact value as text: yes / no for a boolean, the enum value or number as it is. */
function valueText(e: BriefingEvidence, t: (key: string) => string): string {
  if (typeof e.value === 'boolean') return t(`${P}value.${e.value ? 'yes' : 'no'}`);
  const unitKey = `${P}unit.${e.unit}`;
  const unit = hasBriefingMessage(unitKey) ? t(unitKey) : e.unit;
  return unit === '' ? String(e.value) : `${String(e.value)} ${unit}`;
}

export interface BriefingSentenceProps {
  readonly sentence: Sentence;
  /** The section name, for the button's name. */
  readonly section: string;
  /** The sentence's place in its section, from 1. */
  readonly position: number;
  readonly testId: string;
}

export function BriefingSentence({ sentence, section, position, testId }: BriefingSentenceProps) {
  const t = useBriefingT();
  const [open, setOpen] = useState(false);
  return (
    <div data-testid={testId}>
      <span data-testid="briefing-sentence-text">{sentence.text}</span>{' '}
      <Button
        variant="inline-link"
        ariaExpanded={open}
        ariaLabel={t(`${P}evidence.of`, { section, n: position })}
        onClick={() => setOpen((v) => !v)}
        data-testid="briefing-evidence-toggle"
      >
        {t(`${P}evidence`)}
      </Button>
      {open && (
        <ul data-testid="briefing-evidence">
          {sentence.evidence.map((e) => {
            const sourceKey = `${P}source.${e.source}`;
            const sourceName = hasBriefingMessage(sourceKey) ? t(sourceKey) : e.source;
            // U43 (BR438.3): the server sets termId from its fixed source table only (SD-2).
            const termId = e.termId as TermId | undefined;
            return (
              <li key={e.factId} data-testid="briefing-evidence-row">
                <Box variant="span">
                  {sourceName}
                  {termId !== undefined && <GlossaryPopover termId={termId} name={sourceName} />}
                  {e.label === '' ? '' : ` · ${e.label}`}: {valueText(e, t)} ({e.source})
                </Box>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
