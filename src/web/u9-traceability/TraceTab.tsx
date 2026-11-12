// U9 TraceTab (C26 slot intent.detail.trace; BR93.1, BR93.2; frontend-components.md sections 1-4;
// AC1.1.1, AC1.1.3, AC1.3.4, AC1.3.6): from the top - three VisualKit TraceGauges (top FR and sub
// FR "코드·시험 연결", NFR "Met"), the badge row (sub FR gauge counts, broken links, NFR counts,
// read issues + unknown values), the read issue box when there is one (warning + details: the
// path relative to the intent folder and a fixed reason text only), then the tree. Without trace
// records: "추적 정보 없음" and no error notice. A failed C15 shows an error and [다시 시도] in
// the tab only. A new snapshot (dataVersion) asks C15 again; the tree opens its rows again.
import Alert from '@cloudscape-design/components/alert';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Spinner from '@cloudscape-design/components/spinner';
import { useCallback } from 'react';
import { TRACE_READ_REASONS, type TraceView } from '../../shared/contracts/index.ts';
import { useT, type Translate } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { StatusBadge, TraceGauge, type SemanticMeaning } from '../app-shell/visual/index.ts';
import { fetchTrace, fetchTraceNodes, useLoad } from './api.ts';
import { TraceTree } from './TraceTree.tsx';
import { badgeCounts } from './tree-model.ts';

function reasonText(t: Translate, reason: string): string {
  return (TRACE_READ_REASONS as readonly string[]).includes(reason)
    ? t(`u9.reason.${reason}`)
    : t('u9.reason.unknown');
}

function Gauges({ view }: { view: TraceView }) {
  const t = useT();
  const { topFr, subFr, nfr } = view.gauges;
  return (
    <section aria-label={t('u9.gauges.label')} data-testid="u9-trace-gauges">
      <ColumnLayout columns={3} minColumnWidth={200}>
        <TraceGauge
          title={t('u9.gauge.topFr')}
          numerator={topFr.numerator}
          denominator={topFr.denominator}
          caption={t('u9.gauge.frCaption')}
        />
        <TraceGauge
          title={t('u9.gauge.subFr')}
          numerator={subFr.numerator}
          denominator={subFr.denominator}
          caption={t('u9.gauge.frCaption')}
        />
        <div>
          <TraceGauge
            title={t('u9.gauge.nfr')}
            numerator={nfr.numerator}
            denominator={nfr.denominator}
            caption={t('u9.gauge.nfrCaption')}
          />
          <Box color="text-body-secondary" data-testid="u9-trace-nfr-na">
            {t('u9.gauge.nfrNa', { n: nfr.notApplicable })}
          </Box>
        </div>
      </ColumnLayout>
    </section>
  );
}

function Badges({ view, hideBroken }: { view: TraceView; hideBroken: boolean }) {
  const t = useT();
  const counts = badgeCounts(
    view.gauges,
    view.brokenCount,
    view.readIssueCount,
    view.unknownValueCount,
  );
  const all: Array<[string, SemanticMeaning, string]> = [
    [
      'not-applicable',
      'trace.not-applicable',
      t('u9.badge.notApplicable', { n: counts.notApplicable }),
    ],
    ['in-progress', 'trace.in-progress', t('u9.badge.inProgress', { n: counts.inProgress })],
    ['cannot-judge', 'trace.cannot-judge', t('u9.badge.cannotJudge', { n: counts.cannotJudge })],
    ['broken', 'trace.broken', t('u9.badge.broken', { n: counts.broken })],
    ['not-met', 'verdict.not-met', t('u9.badge.notMet', { n: counts.notMet })],
    ['unverified', 'verdict.unverified', t('u9.badge.unverified', { n: counts.unverified })],
    [
      'nfr-not-applicable',
      'verdict.not-applicable',
      t('u9.badge.nfrNotApplicable', { n: counts.nfrNotApplicable }),
    ],
    ['read-issues', 'neutral', t('u9.badge.readIssues', { n: counts.readIssues })],
  ];
  // U20 (BR124.4): the broken badge drops out of the row while not-yet (a broken COUNT); the
  // other badges and every server value stay.
  const badges = hideBroken ? all.filter(([id]) => id !== 'broken') : all;
  return (
    <ul
      aria-label={t('u9.badges.label')}
      data-testid="u9-trace-badges"
      style={{
        listStyle: 'none',
        padding: 0,
        margin: 0,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--atlas-space-xs)',
      }}
    >
      {badges.map(([id, meaning, text]) => (
        <li key={id} data-badge={id}>
          {/* U37 (BR375.3): the read-issues badge carries the warning icon (was a sign in its text). */}
          <StatusBadge
            meaning={meaning}
            text={text}
            {...(id === 'read-issues' ? { icon: 'status-warning' as const } : {})}
          />
        </li>
      ))}
    </ul>
  );
}

function ReadIssues({ view }: { view: TraceView }) {
  const t = useT();
  const total = view.readIssueCount + view.unknownValueCount;
  if (total === 0) return null;
  return (
    <div data-testid="u9-trace-issues">
      <Alert type="warning" header={t('u9.issues.header', { n: total })}>
        <SpaceBetween size="xs">
          <span>{t('u9.issues.body')}</span>
          {view.unknownValueCount > 0 && (
            <span>{t('u9.issues.unknownValues', { n: view.unknownValueCount })}</span>
          )}
          {view.readIssues.length > 0 && (
            <ExpandableSection
              headerText={t('u9.issues.details')}
              data-testid="u9-trace-issues-toggle"
            >
              <ul data-testid="u9-trace-issues-list">
                {view.readIssues.map((issue, i) => (
                  <li key={`${issue.filePath}:${issue.line ?? ''}:${i}`}>
                    <code>
                      {issue.line === null
                        ? issue.filePath
                        : t('u9.issues.line', { path: issue.filePath, line: issue.line })}
                    </code>
                    {' — '}
                    {reasonText(t, issue.reason)}
                  </li>
                ))}
              </ul>
              {view.readIssuesTruncated && (
                <Box>
                  {t('u9.issues.more', {
                    shown: view.readIssues.length,
                    total: view.readIssueCount,
                  })}
                </Box>
              )}
            </ExpandableSection>
          )}
        </SpaceBetween>
      </Alert>
    </div>
  );
}

export function TraceTab({ context }: SlotProps) {
  const t = useT();
  const intentKey = context.intentKey ?? '';
  const load = useCallback(() => fetchTrace(intentKey), [intentKey]);
  const trace = useLoad(`trace:${intentKey}`, load);
  const loadChildren = useCallback(
    (path: string, offset: number) => fetchTraceNodes(intentKey, path, offset).then((r) => r.data),
    [intentKey],
  );
  if (trace.phase === 'loading') {
    return (
      <Box data-testid="u9-trace-loading">
        <Spinner /> {t('u9.loading')}
      </Box>
    );
  }
  if (trace.phase === 'error') {
    return (
      <SpaceBetween direction="horizontal" size="s" alignItems="center">
        <Box color="text-status-error" data-testid="u9-trace-error">
          {t('u9.error')}
        </Box>
        <Button onClick={trace.retry} data-testid="u9-trace-retry">
          {t('u9.retry')}
        </Button>
      </SpaceBetween>
    );
  }
  const view = trace.value;
  if (!view.hasTrace) {
    return (
      <SpaceBetween size="m">
        <Box data-testid="u9-trace-none">{t('u9.none.detail')}</Box>
        <ReadIssues view={view} />
      </SpaceBetween>
    );
  }
  // U20 (BR124.4-BR124.5): while not-yet the waiting message takes the gauges' place and the
  // broken badge drops out; the tree below renders its nodes unchanged. Every other state keeps
  // today's rendering; server values never change - display only.
  const notYet = view.traceState === 'not-yet';
  return (
    <div data-testid="u9-trace-tab">
      <SpaceBetween size="l">
        {notYet ? (
          <Box data-testid="u9-trace-not-yet">{t('u9.state.notYet.detail')}</Box>
        ) : (
          <Gauges view={view} />
        )}
        <Badges view={view} hideBroken={notYet} />
        <ReadIssues view={view} />
        <section aria-labelledby="u9-trace-tree-title">
          <h2 id="u9-trace-tree-title" style={{ marginBottom: 0 }}>
            {t('u9.tree.title')}
          </h2>
          <Box color="text-body-secondary" fontSize="body-s" data-testid="u9-trace-help">
            {t('u9.tree.help')}
          </Box>
          <TraceTree roots={view.roots} loadChildren={loadChildren} />
        </section>
      </SpaceBetween>
    </div>
  );
}
