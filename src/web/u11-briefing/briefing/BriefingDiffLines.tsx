// U45 the card's difference from the previous briefing (rules.md BR453.5; security-design.md SD-2,
// SD-3, SD-7; logical-components.md LC-15): one line under the items - "since last time (<when>):
// n new · m gone", or that nothing changed - and, when items are gone, a collapsed
// ExpandableSection "사라진 안건 m" with those sentences and their evidence (the card's sentence
// part) and, first, the pseudonyms note when the server says the previous table was gone. The
// '사람 N' rule stays on the server (pseudonymsKept). Every text is a React text child.
import Box from '@cloudscape-design/components/box';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import SpaceBetween from '@cloudscape-design/components/space-between';
import type { BriefingDiff } from '../../../shared/contracts/index.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { formatDateTime } from '../../app-shell/visual/index.ts';
import { useBriefingT } from './briefing-messages.ts';
import { BriefingSentence } from './BriefingSentence.tsx';

const P = 'u11.briefing.';

export function BriefingDiffLines({ diff }: { readonly diff: BriefingDiff }) {
  const t = useBriefingT();
  const { lang } = useShell();
  const at = formatDateTime(
    diff.previousGeneratedAt,
    lang,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const n = diff.newItems.length;
  const m = diff.goneItems.length;
  const name = t(`${P}diff.gone.name`);
  return (
    <SpaceBetween size="xs">
      <Box data-testid="briefing-diff-line">
        {n + m === 0 ? t(`${P}diff.none`, { at }) : t(`${P}diff.line`, { at, n, m })}
      </Box>
      {m > 0 && (
        <div data-testid="briefing-diff-gone">
          <ExpandableSection headerText={t(`${P}diff.gone`, { m })}>
            <SpaceBetween size="xs">
              {diff.pseudonymsKept === true && (
                <Box variant="small" data-testid="briefing-diff-pseudonyms">
                  {t(`${P}pseudonyms-kept`)}
                </Box>
              )}
              <ul>
                {diff.goneItems.map((s, i) => (
                  <li key={i}>
                    <BriefingSentence
                      sentence={s}
                      section={name}
                      position={i + 1}
                      testId="briefing-gone-sentence"
                    />
                  </li>
                ))}
              </ul>
            </SpaceBetween>
          </ExpandableSection>
        </div>
      )}
    </SpaceBetween>
  );
}
