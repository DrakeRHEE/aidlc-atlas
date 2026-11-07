// U18 SummaryLine (BR117.1, AC2.2.1, US2.2): the six dashboard counts as one plain text line -
// '조직 n · 프로젝트 n · 팀 n · 인텐트 n · 진행 중 n · 미분류 n' - with a trailing
// '조직 탐색 →' link to the explorer. The values are the same DashboardCounts the cards showed
// (no extra request, NFR1.181); digits are tabular (u3.css); the line is text, not a card, and
// wraps at word boundaries on narrow screens. ko and en messages (u3.dashboard.summary.*).
import Link from '@cloudscape-design/components/link';
import type { DashboardCounts } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { scopeHref } from '../u1-walking-skeleton/scope.ts';
import './u3.css';

export function SummaryLine({ data }: { data: DashboardCounts }) {
  const t = useT();
  const items = [
    t('u3.dashboard.summary.orgs', { n: data.orgCount }),
    t('u3.dashboard.summary.projects', { n: data.projectCount }),
    t('u3.dashboard.summary.spaces', { n: data.spaceCount }),
    t('u3.dashboard.summary.intents', { n: data.intentCount }),
    t('u3.dashboard.summary.inFlight', { n: data.inFlightCount }),
    t('u3.dashboard.summary.unassigned', { n: data.unassignedProjectCount }),
  ];
  const explore = scopeHref({});
  return (
    <div className="u3-summary-line" data-testid="dashboard-summary-line">
      <span data-testid="dashboard-summary-counts">{items.join(' · ')}</span>{' '}
      <Link
        href={explore}
        onFollow={followHandler(explore)}
        data-testid="dashboard-summary-explore"
      >
        {t('u3.dashboard.summary.explore')}
      </Link>
    </div>
  );
}
