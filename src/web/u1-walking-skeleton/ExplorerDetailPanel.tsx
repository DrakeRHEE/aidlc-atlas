// U19 explorer detail panel (BR119.2, AC1.1.5): the chosen target's summary per level, every
// value from the functional-spec section 2 source table - tree aggregates and the body list's
// answer through the shared store (no duplicate request), the in-flight count through the
// panel-local hook (panel-request.ts), the project plugin slot through the existing number
// slot (it fetches on its own), the intent through the reused IntentDetailHeader. The
// mockup's intent key-numbers row is intentionally dropped (AC1.1.5 fixes the list). All
// numbers are MetricCard (U18); loading shows the card skeleton; a failed panel request shows
// inside the panel only (NFR9.191). This file loads as the lazy `explorer-panel` chunk.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { LazyEmptyState } from '../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { useSplitPanel } from '../app-shell/shell-context.tsx';
import { MetricCard, Skeleton } from '../app-shell/visual/index.ts';
import { NumberSlot } from '../u3-hierarchy-people/slots.tsx';
import {
  EXPLORER_PANEL_OWNER,
  PANEL_INTENT_ROWS,
  useExplorerPanelState,
  useExplorerPanelPending,
  type ExplorerPanelData,
} from './explorer-panel-state.ts';
import { IntentDetailHeader } from './IntentDetailHeader.tsx';
import { intentHref } from './IntentList.tsx';
import { useInFlightCount, type InFlightCount } from './panel-request.ts';
import './u1.css';

const enc = encodeURIComponent;

/** One number card; null draws the loading skeleton in the same place. */
function Card(props: { label: string; value: number | null; testid: string }) {
  const t = useT();
  if (props.value === null) return <Skeleton shape="card" busyLabel={t('u1.panel.loading')} />;
  return (
    <MetricCard
      label={props.label}
      value={String(props.value)}
      testids={{ root: props.testid, value: `${props.testid}-value` }}
    />
  );
}

/** The in-flight count card; a failure renders inside the panel only (NFR9.191). */
function InFlightCard(props: { inFlight: InFlightCount }) {
  const t = useT();
  const { count, failed, retry } = props.inFlight;
  if (failed) {
    return (
      <SpaceBetween size="xs" direction="horizontal">
        <Box data-testid="explorer-panel-in-flight-failed">{t('u1.panel.loadFailed')}</Box>
        <Button onClick={retry} data-testid="explorer-panel-in-flight-retry">
          {t('u1.panel.retry')}
        </Button>
      </SpaceBetween>
    );
  }
  return <Card label={t('u1.panel.inFlight')} value={count} testid="explorer-panel-in-flight" />;
}

/** BR119.4: the full-detail link opens the existing detail routes (followHandler). */
function FullDetailLink(props: { href: string; testid: string }) {
  const t = useT();
  return (
    <Link href={props.href} onFollow={followHandler(props.href)} data-testid={props.testid}>
      {t('u1.panel.fullDetail')}
    </Link>
  );
}

function PanelContent(props: { data: ExplorerPanelData; inFlight: InFlightCount }) {
  const t = useT();
  const panel = useSplitPanel();
  const { data, inFlight } = props;
  const { level, key } = data.selection;
  if (level === 'org') {
    return (
      <SpaceBetween size="m" direction="horizontal">
        <Card
          label={t('u1.panel.projects')}
          value={data.projectCount ?? null}
          testid="explorer-panel-projects"
        />
        <Card
          label={t('u1.panel.spaces')}
          value={data.spaceCount ?? null}
          testid="explorer-panel-spaces"
        />
        <Card
          label={t('u1.panel.intents')}
          value={data.intentTotal ?? null}
          testid="explorer-panel-intents"
        />
      </SpaceBetween>
    );
  }
  if (level === 'project') {
    return (
      <SpaceBetween size="m">
        <SpaceBetween size="m" direction="horizontal">
          <Card
            label={t('u1.panel.spaces')}
            value={data.spaceCount ?? null}
            testid="explorer-panel-spaces"
          />
          <Card
            label={t('u1.panel.intents')}
            value={data.intentTotal ?? null}
            testid="explorer-panel-intents"
          />
          <InFlightCard inFlight={inFlight} />
          {/* The project detail's plugin number slot, fetching on its own (U16 owns the text). */}
          <NumberSlot id="project.summary.pluginsEnabled" context={{ projectKey: key }} />
        </SpaceBetween>
        <div>
          <Box variant="awsui-key-label">{t('u1.panel.teamList')}</Box>
          <ul className="u1-panel-list" data-testid="explorer-panel-team-list">
            {(data.spaces ?? []).map((space) => (
              <li key={space.spaceKey}>
                {space.name} · {space.intentCount}
              </li>
            ))}
          </ul>
        </div>
        <FullDetailLink href={`/projects/${enc(key)}`} testid="explorer-project-detail-link" />
      </SpaceBetween>
    );
  }
  if (level === 'space') {
    return (
      <SpaceBetween size="m">
        <SpaceBetween size="m" direction="horizontal">
          <Card
            label={t('u1.panel.intents')}
            value={data.spaceIntentCount ?? null}
            testid="explorer-panel-intents"
          />
          <InFlightCard inFlight={inFlight} />
        </SpaceBetween>
        <div>
          <Box variant="awsui-key-label">
            {t('u1.panel.intentList', { count: PANEL_INTENT_ROWS })}
          </Box>
          {data.intents === undefined ? (
            <Skeleton shape="row" busyLabel={t('u1.panel.loading')} />
          ) : (
            <ul className="u1-panel-list" data-testid="explorer-panel-intent-list">
              {data.intents.map((intent) => (
                <li key={intent.intentKey}>
                  <Link
                    href={intentHref(intent)}
                    onFollow={(event) => {
                      // A user selection: the detail fronts (BR119.5).
                      followHandler(intentHref(intent))(event);
                      panel.open(EXPLORER_PANEL_OWNER);
                    }}
                    data-testid="explorer-panel-intent-link"
                  >
                    {intent.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <FullDetailLink href={`/spaces/${enc(key)}`} testid="explorer-space-detail-link" />
      </SpaceBetween>
    );
  }
  return (
    <SpaceBetween size="s">
      <FullDetailLink href={`/intents/${enc(key)}`} testid="explorer-intent-detail-link" />
      {data.detail !== undefined && <IntentDetailHeader intent={data.detail} />}
    </SpaceBetween>
  );
}

export default function ExplorerDetailPanel() {
  const t = useT();
  const data = useExplorerPanelState();
  const pending = useExplorerPanelPending();
  const { level, key } = data?.selection ?? { level: 'org' as const, key: '' };
  // One in-flight query per scope key, only for the levels whose table names it (BR119.2).
  const inFlight = useInFlightCount(
    level === 'project' ? { projectKey: key } : level === 'space' ? { spaceKey: key } : null,
  );
  if (data === null) {
    // A pending selection is loading its data (review fix, Major 1): show the loading card
    // instead of handing over. Without a pending selection this state is transient only
    // (the shell hands the panel over or closes it, BR121.5).
    if (pending) {
      return <Skeleton shape="card" busyLabel={t('u1.panel.loading')} />;
    }
    // U28 (BR263.1): the same first-screen empty state as the explorer page.
    return (
      <LazyEmptyState
        place="explorer.first"
        fallback={t('u1.panel.noSelection')}
        testId="explorer-detail-panel-empty"
      />
    );
  }
  return (
    <div data-testid="explorer-detail-panel">
      <PanelContent data={data} inFlight={inFlight} />
    </div>
  );
}
