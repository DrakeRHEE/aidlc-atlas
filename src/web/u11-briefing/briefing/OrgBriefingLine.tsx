// U44 dashboard org briefing line (rules.md BR446.1-BR446.6, BR447.1, BR448.1; functional-spec.md
// sections 6.1-6.3; security-design.md SD-7; logical-components.md LC-19), in the `briefing`
// chunk under the lead sentence (place dashboard.org-briefing). One org request for the line and
// the card (useBriefing({ org: true }); while generating, one GET a second - the hook's one timer);
// the dashboard's 5-minute re-read never creates a briefing. The line follows org-line-state.ts:
//   - loading keeps one body line's height (aria-busy) so nothing below moves by a line;
//   - a summary is '(AI 생성 badge) 조직 브리핑: <summary>' (a React text child, wrapped, never
//     cut), with ' · 데이터가 바뀌었습니다' when the data changed;
//   - [브리핑 보기] / [브리핑 접기] (an inline link button with aria-expanded and aria-controls)
//     opens the org card right under the line, closed whenever the screen opens; the card is a
//     region named by its h2 head (requester choice A, 2026-11-19: no h2 stands between the page
//     h1 and the line, so an h3 broke axe heading-order) with the organization's anomaly list;
//   - '팀별 브리핑 보기' is a link to the team status head on this screen: the default move is
//     stopped, the head is looked up when clicked, scrolled to (at once with reduced motion,
//     smoothly otherwise) and focused; without it (not loaded, failed, no space) /explore opens.
// A failed request leaves the team link only, with nothing on the console.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useId, useState } from 'react';
import { navigate } from '../../app-shell/router.ts';
import { TintedBadge } from '../../app-shell/visual/index.ts';
import { AnomalySlot } from '../AnomalySlot.tsx';
import { TEAM_STATUS_HEAD_ID } from '../anomalies/TeamStatus.tsx';
import { BriefingPanel } from './BriefingPanel.tsx';
import { useBriefingT } from './briefing-messages.ts';
import { orgLineOf, type OrgLine } from './org-line-state.ts';
import { useBriefing } from './use-briefing.ts';

const ORG = { org: true } as const;
const P = 'u11.briefing.';

/** BR446.3: where the team link goes without the team status head (the explorer). */
export const TEAMS_FALLBACK_HREF = '/explore';
const TEAM_STATUS_ID = TEAM_STATUS_HEAD_ID;

/** SD-7: to the team status head when it is on the screen now, else to the explorer. */
export function followTeams(event: { preventDefault(): void }): void {
  event.preventDefault();
  const head = document.getElementById(TEAM_STATUS_ID);
  if (head === null) {
    navigate(TEAMS_FALLBACK_HREF);
    return;
  }
  const reduce =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  head.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  head.focus({ preventScroll: true });
}

/** The line's words for its state (nothing for hidden and unavailable). */
function LineText({ line }: { line: OrgLine }) {
  const t = useBriefingT();
  const changed = line.dataChanged ? ` · ${t(`${P}org.changed`)}` : '';
  if (line.state === 'make') return <Box data-testid="org-briefing-text">{t(`${P}org.make`)}</Box>;
  if (line.state === 'generating') {
    return <Box data-testid="org-briefing-text">{t(`${P}org.generating`)}</Box>;
  }
  if (line.state === 'failed') {
    return <Box data-testid="org-briefing-text">{t(`${P}org.failed`)}</Box>;
  }
  if (line.state === 'not-made') {
    return (
      <Box data-testid="org-briefing-text">
        {t(`${P}org.not-made`, { n: line.dropped ?? 0 })}
        {changed}
      </Box>
    );
  }
  if (line.state !== 'summary' && line.state !== 'summary-dropped') return null;
  return (
    <SpaceBetween direction="horizontal" size="xs" alignItems="center">
      <TintedBadge text={t(`${P}ai.badge`)} testId="org-briefing-ai" />
      <Box data-testid="org-briefing-text">
        {t(`${P}org.summary`)} {line.summary ?? t(`${P}summary.dropped`)}
        {changed}
      </Box>
    </SpaceBetween>
  );
}

export function OrgBriefingLine() {
  const t = useBriefingT();
  const briefing = useBriefing(ORG);
  const line = orgLineOf(briefing.state, briefing.failed);
  const [open, setOpen] = useState(false);
  const cardId = useId();
  const headId = useId();
  if (line.state === 'loading') {
    // BR446.6: one body line's height while the first answer is on its way.
    return (
      <div
        data-testid="org-briefing-loading"
        aria-busy="true"
        style={{ minHeight: 'var(--atlas-font-body-line-height)' }}
      >
        <span className="atlas-visually-hidden">{t(`${P}org.loading`)}</span>
      </div>
    );
  }
  const shown = open && line.showOpen;
  return (
    <div data-testid="org-briefing" data-state={line.state}>
      <SpaceBetween direction="horizontal" size="xs" alignItems="center">
        <LineText line={line} />
        {line.showOpen && (
          <Button
            variant="inline-link"
            ariaExpanded={shown}
            ariaControls={cardId}
            onClick={() => setOpen((was) => !was)}
            data-testid="org-briefing-toggle"
          >
            {t(shown ? `${P}org.close` : `${P}org.open`)}
          </Button>
        )}
        {line.showTeamLink && (
          <Link href={`#${TEAM_STATUS_ID}`} onFollow={followTeams} data-testid="org-briefing-teams">
            {t(`${P}org.teams`)}
          </Link>
        )}
      </SpaceBetween>
      {/* The card place is always there (aria-controls names it); the card only when open. */}
      <div id={cardId} data-testid="org-briefing-card-place">
        {shown && (
          <Box margin={{ top: 's' }}>
            <div role="region" aria-labelledby={headId} data-testid="org-briefing-card">
              <BriefingPanel
                briefing={briefing}
                scope={null}
                headingLevel={2}
                headId={headId}
                fallback={<AnomalySlot scope={null} footer="none" />}
              />
            </div>
          </Box>
        )}
      </div>
    </div>
  );
}
