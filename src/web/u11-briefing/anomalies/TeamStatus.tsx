// U43 team status cards (C49, C59 dashboard.team-status; rules.md BR434.1, BR435.1-BR435.4;
// security-design.md SD-3, SD-6; scalability-design.md SCD-2): one h2 container "팀 상황" at
// the bottom of the dashboard with one card per space, in the answer's order (the server's
// urgent-first order; no limit, the columns wrap). A card is the space name as an h3 link to the
// team detail (the space key encoded - u11 screens cannot import web-u3's spaceHref, so the card
// builds the same path), the three counts as words and numbers, the most severe anomaly as a
// tinted severity badge with its kind and target (or the positive empty line), and a small stale
// line. Loading and failure stay in this place (useResource; one line, [다시 시도]); with no
// space at all nothing is drawn. Server values are React text children only. Lazy: it loads
// with the `anomalies` chunk through boundary.tsx.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback } from 'react';
import type { SpaceStatus, SpaceStatusList } from '../../../shared/contracts/index.ts';
import { apiGet } from '../../api/client.ts';
import type { Translate } from '../../app-shell/messages.ts';
import { followHandler } from '../../app-shell/router.ts';
import { useResource } from '../../app-shell/use-resource.ts';
import { TintedBadge, type SemanticMeaning } from '../../app-shell/visual/index.ts';
import { hasPartMessage, usePartT } from '../part-messages.ts';

/** C49: the one request of the place. */
export const TEAM_STATUS_PATH = '/anomalies/spaces';

/** U44 (BR446.3): the head's id - the dashboard org line's '팀별 브리핑 보기' goes there. */
export const TEAM_STATUS_HEAD_ID = 'atlas-team-status';

/** The team detail of a space (the web-u3 path, built here: BR435.1). */
export const teamHref = (spaceKey: string): string => `/spaces/${encodeURIComponent(spaceKey)}`;

/**
 * Code review Minor 3: many spaces share a name (the demo has five `default`), so the link's
 * accessible name adds the space's project (the space key before its last `/`) after the visible
 * name; the visible name stays first (WCAG 2.5.3). Language-neutral, so no message key.
 */
export const teamLinkName = (status: SpaceStatus): string => {
  const cut = status.spaceKey.lastIndexOf('/');
  return cut > 0 ? `${status.label} (${status.spaceKey.slice(0, cut)})` : status.label;
};

/** The severity tints (the colour never carries the meaning alone: the badge says it). */
const SEVERITY_MEANINGS: Readonly<Record<string, SemanticMeaning>> = {
  high: 'verdict.not-met',
  medium: 'verdict.unverified',
  low: 'neutral',
};

const P = 'u11.anomalies.';
const wordingOr = (t: Translate, key: string, raw: string): string =>
  hasPartMessage(`${P}${key}`) ? t(`${P}${key}`) : raw;

function TopLine({ status, t }: { status: SpaceStatus; t: Translate }) {
  const top = status.top;
  if (top === null) return <Box data-testid="team-status-none">{t(`${P}team.none`)}</Box>;
  return (
    <SpaceBetween direction="horizontal" size="xs" alignItems="center">
      <TintedBadge
        text={wordingOr(t, `severity.${top.severity}`, top.severity)}
        meaning={SEVERITY_MEANINGS[top.severity] ?? 'neutral'}
        testId="team-status-severity"
      />
      <Box variant="strong" data-testid="team-status-kind">
        {wordingOr(t, `kind.${top.kind}`, top.kind)}
      </Box>
      <span data-testid="team-status-target">{top.target.label}</span>
    </SpaceBetween>
  );
}

function Card({ status, t }: { status: SpaceStatus; t: Translate }) {
  const href = teamHref(status.spaceKey);
  return (
    <div data-testid="team-status-card" data-space={status.spaceKey}>
      <SpaceBetween size="xxs">
        <Box variant="h3">
          <Link
            href={href}
            onFollow={followHandler(href)}
            ariaLabel={teamLinkName(status)}
            data-testid="team-status-link"
          >
            {status.label}
          </Link>
        </Box>
        <Box data-testid="team-status-counts">
          <span className="atlas-number">{t(`${P}team.counts`, { ...status.counts })}</span>
        </Box>
        <TopLine status={status} t={t} />
        {status.stale && (
          <Box variant="small" color="text-body-secondary" data-testid="team-status-stale">
            {t(`${P}team.stale`)}
          </Box>
        )}
      </SpaceBetween>
    </div>
  );
}

export function TeamStatus() {
  const t = usePartT();
  const load = useCallback(
    (signal: AbortSignal) =>
      apiGet<SpaceStatusList>(TEAM_STATUS_PATH, { signal }).then((answer) => answer.data),
    [],
  );
  const { value, failed, reload } = useResource('anomalies:spaces', load, {
    failureLog: 'u43-team-status-failed',
  });
  if (value !== null && value.items.length === 0) return null;
  let body;
  if (failed) {
    body = (
      <SpaceBetween direction="horizontal" size="s" alignItems="center">
        <Box data-testid="team-status-failed">{t(`${P}failed`)}</Box>
        <Button onClick={reload} data-testid="team-status-retry">
          {t(`${P}retry`)}
        </Button>
      </SpaceBetween>
    );
  } else if (value === null) {
    body = (
      <Box aria-live="polite" data-testid="team-status-loading">
        {t(`${P}loading`)}
      </Box>
    );
  } else {
    body = (
      <ColumnLayout columns={4} minColumnWidth={240}>
        {value.items.map((status) => (
          <Card key={status.spaceKey} status={status} t={t} />
        ))}
      </ColumnLayout>
    );
  }
  return (
    <div data-testid="team-status">
      {/* U44 (BR446.3, SD-7): the head text is the dashboard org line's team link target. */}
      <Container
        header={
          <Header variant="h2">
            <span id={TEAM_STATUS_HEAD_ID} tabIndex={-1} data-testid="team-status-head">
              {t(`${P}team.title`)}
            </span>
          </Header>
        }
      >
        {body}
      </Container>
    </div>
  );
}
