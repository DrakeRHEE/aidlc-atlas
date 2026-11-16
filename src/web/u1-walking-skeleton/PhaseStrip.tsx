// U40 phase strip (BR401.2, BR401.3; AC9.3.3, AC9.3.4; NFR2.401, NFR3.403): the five AI-DLC
// phases of an intent in their fixed order on one line under the header's key-value row - per
// phase the phase colour dot, the phase name in the screen language and a status glyph (✓
// verified, — skipped, ● active, none while pending). The dot, name and glyph are hidden from
// screen readers; each phase has ONE visually hidden text "<phase>: <status>", so a phase is
// read once and never by colour alone. The names come from the fixed phase ids, never from the
// record's own text (a name outside the five is left out). A narrow place wraps phase by phase.
// An intent without recorded phases shows the dash as before.
import { useT } from '../app-shell/messages.ts';
import { semanticColor } from '../app-shell/visual/index.ts';
import { phaseStripModel, type PhaseStatus } from '../app-shell/visual/phase-progress.ts';
// Its own small sheet: u1.css loads with the lazy explorer screens, the header is in the entry.
import './phase-strip.css';

const GLYPHS: Readonly<Record<PhaseStatus, string>> = {
  Verified: '✓',
  Skipped: '—',
  Active: '●',
  Pending: '',
};

export function PhaseStrip({ phaseProgress }: { phaseProgress: Readonly<Record<string, string>> }) {
  const t = useT();
  const { items, dropped } = phaseStripModel(phaseProgress);
  // BR401.3: no recorded phase - an empty map, or (review Minor 5) only names outside the five,
  // so nothing matched - is the dash of before, not five "skipped" phases.
  const names = Object.keys(phaseProgress).length;
  if (names === 0 || dropped === names) {
    return <span data-testid="phase-strip-empty">{t('u1.dash')}</span>;
  }
  return (
    <ul className="u1-phase-strip" aria-label={t('u1.detail.phases')} data-testid="phase-strip">
      {items.map(({ phase, status }) => {
        const name = t(semanticColor(`phase.${phase}`).labelKey);
        return (
          <li key={phase} data-testid="phase-strip-item" data-phase={phase} data-status={status}>
            <span className="u1-phase-strip__seen" aria-hidden="true">
              <span
                className="u1-phase-strip__dot"
                style={{ backgroundColor: semanticColor(`phase.${phase}`).graphic }}
              />
              {name}
              {GLYPHS[status] !== '' && (
                <span className="u1-phase-strip__glyph">{GLYPHS[status]}</span>
              )}
            </span>
            {/* The same "<phase>: <status>" shape in both languages, so no message of its own. */}
            <span className="atlas-visually-hidden">
              {name}: {t(`u1.phase.${status}`)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
