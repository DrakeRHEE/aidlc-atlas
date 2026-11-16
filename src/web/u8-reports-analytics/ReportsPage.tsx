// Report screen /reports (W34-W36; BR68.2, NFR1.65): five tabs in the address (tab), the
// shared period of the summary, bottleneck and quality tabs (preset, from, to), and the two
// tabs without a period. Without a period in the address the summary is first asked without
// one: the server picks the first period (last week, or the sample reference period) in its
// own time zone and the address is filled with it (replaceState, so Back does not loop). Each
// tab asks only for its own data; a period change aborts the request it replaces.
// U38 (BR381.2): the title is the shared PageHeader (its description unchanged; the export
// button's place is U41's).
// U41 (BR411.1): the page head's actions hold one empty place (u8-header-actions) passed down by
// ExportSlotContext; the summary tab draws its export menu into it, and the menu is drawn off
// while the summary is asked for or failed. Other tabs draw nothing there.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Tabs from '@cloudscape-design/components/tabs';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type {
  AnalyticsData,
  AnalyticsKind,
  BottleneckAnalytics,
  DefaultPeriod,
  FeaturedTargets,
  OrgComparisonAnalytics,
  PluginSpreadAnalytics,
  QualityAnalytics,
  ReportMeta,
  RuleSpreadAnalytics,
} from '../../shared/contracts/index.ts';
import { apiGet } from '../api/client.ts';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { navigate, useLocationState } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { useShell } from '../app-shell/shell-context.tsx';
import { fetchAnalytics, fetchSummary, type PeriodDates, type ReportEnvelope } from './api.ts';
import { BottleneckTab } from './BottleneckTab.tsx';
import { OrgComparisonTab } from './OrgComparisonTab.tsx';
import {
  PERIOD_TABS,
  readReportsLocation,
  REPORT_TABS,
  REPORTS_PATH,
  reportsPath,
  type ReportsLocation,
  type ReportTab,
} from './paths.ts';
import { PeriodPicker, presetDates, type PeriodChoice } from './PeriodPicker.tsx';
import { QualityTab } from './QualityTab.tsx';
import { RuleSpreadTab } from './RuleSpreadTab.tsx';
import { SpreadTabBoundary } from './SpreadTabBoundary.tsx';
import { DisabledExport, ExportSlotContext, SummarySkeleton, SummaryTab } from './SummaryTab.tsx';
import { useReportRequest } from './use-report-request.ts';

/** Replaces the address without a new history entry (the router listens to popstate). */
function replaceLocation(href: string): void {
  window.history.replaceState(null, '', href);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

/** U7 selfIncluded in sample mode (/demo/featured); false when unknown (never an error). */
function useSelfIncluded(): boolean {
  const { dataVersion, statusMeta } = useShell();
  const [self, setSelf] = useState<{ key: string; value: boolean } | null>(null);
  const demo = statusMeta?.dataMode === 'demo';
  const key = `${dataVersion}`;
  useEffect(() => {
    if (!demo) return undefined;
    let active = true;
    apiGet<FeaturedTargets>('/demo/featured').then(
      (answer) => {
        if (active) {
          setSelf({ key, value: answer.data.mode === 'demo' && answer.data.selfIncluded });
        }
      },
      () => {
        if (active) setSelf({ key, value: false });
      },
    );
    return () => {
      active = false;
    };
  }, [demo, key]);
  return demo && self !== null && self.key === key && self.value;
}

function Status(props: { loading: boolean; failed: boolean; invalid: boolean; reload(): void }) {
  const t = useT();
  if (props.invalid) {
    // BR61.3: a 400 for the period - choose another one (the shell shows no error notice).
    return (
      <Box data-testid="u8-period-invalid" color="text-status-error">
        {t('u8.period.invalid')}
      </Box>
    );
  }
  if (props.failed) {
    return (
      <Container>
        <SpaceBetween size="s" direction="horizontal">
          <Box data-testid="u8-error">{t('u8.error')}</Box>
          <Button onClick={props.reload}>{t('u8.retry')}</Button>
        </SpaceBetween>
      </Container>
    );
  }
  return (
    <Box data-testid="u8-loading" aria-live="polite">
      {props.loading ? t('u8.loading') : ''}
    </Box>
  );
}

interface TabProps {
  readonly location: ReportsLocation;
  readonly period: PeriodDates | null;
  onMeta(meta: ReportMeta): void;
}

function SummaryPanel({ period, onMeta }: TabProps) {
  const selfIncluded = useSelfIncluded();
  const load = useCallback(
    (signal: AbortSignal) =>
      fetchSummary(period, signal).then((answer) => {
        onMeta(answer.meta);
        return answer;
      }),
    [period, onMeta],
  );
  const key = period ? `u8:summary:${period.from}:${period.to}` : null;
  const request = useReportRequest(key, load);
  if (!request.value) {
    // U14 (BR103.2): the card places stay drawn while the summary loads.
    return (
      <>
        <DisabledExport />
        <Status {...request} />
        {request.loading && !request.failed && !request.invalid && <SummarySkeleton />}
      </>
    );
  }
  return <SummaryTab summary={request.value.data} selfIncluded={selfIncluded} />;
}

function AnalyticsPanel<K extends AnalyticsKind>(props: TabProps & { kind: K }) {
  const { kind, period, onMeta } = props;
  const takesPeriod = kind === 'bottleneck' || kind === 'quality';
  const load = useCallback(
    (signal: AbortSignal) =>
      fetchAnalytics(kind, takesPeriod ? period : null, signal).then((answer) => {
        onMeta(answer.meta);
        return answer;
      }),
    [kind, takesPeriod, period, onMeta],
  );
  const key =
    takesPeriod && period === null
      ? null
      : `u8:${kind}:${takesPeriod && period ? `${period.from}:${period.to}` : 'all'}`;
  const request = useReportRequest(key, load);
  const answer = request.value as ReportEnvelope<AnalyticsData[AnalyticsKind]> | null;
  if (!answer) return <Status {...request} />;
  switch (kind) {
    case 'bottleneck':
      return <BottleneckTab data={answer.data as BottleneckAnalytics} allTime={period === null} />;
    case 'quality':
      return <QualityTab data={answer.data as QualityAnalytics} />;
    case 'org-comparison':
      return <OrgComparisonTab data={answer.data as OrgComparisonAnalytics} />;
    case 'rule-spread':
      return <RuleSpreadTab data={answer.data as RuleSpreadAnalytics} />;
    default:
      // U21 (BR131.4, NFR10.211): the plugin-spread body is the lazy `plugin-spread` chunk.
      return <SpreadTabBoundary data={answer.data as PluginSpreadAnalytics} />;
  }
}

export function ReportsPage() {
  const t = useT();
  const { params } = useLocationState();
  const location = readReportsLocation(params);
  const [timeZone, setTimeZone] = useState<string | null>(null);
  const [first, setFirst] = useState<DefaultPeriod | null>(null);
  const zoneUsed = useRef<string | null>(null);
  const usesPeriod = PERIOD_TABS.includes(location.tab);
  const { from, to } = location;
  // One object per period, so the requests depend on the dates only.
  const period: PeriodDates | null = useMemo(() => (from && to ? { from, to } : null), [from, to]);
  const locationRef = useRef(location);
  useEffect(() => {
    locationRef.current = location;
  });

  // W34 step 3: a preset made in another zone than the server's is made again, once.
  const onMeta = useCallback(
    (meta: ReportMeta) => {
      setTimeZone(meta.timeZone);
      if (meta.defaultPeriod) setFirst(meta.defaultPeriod);
      const loc = locationRef.current;
      if (
        loc.preset &&
        loc.preset !== 'custom' &&
        zoneUsed.current !== null &&
        zoneUsed.current !== meta.timeZone
      ) {
        zoneUsed.current = meta.timeZone;
        const dates = presetDates(loc.preset, meta.timeZone, Date.now());
        if (dates.from !== loc.from || dates.to !== loc.to) {
          replaceLocation(reportsPath({ ...loc, ...dates }));
        }
      }
    },
    [setTimeZone, setFirst],
  );

  // W34 step 1, W36 step 1: no period in the address -> ask for the first one.
  const needsFirst = usesPeriod && period === null;
  const loadFirst = useCallback(
    (signal: AbortSignal) =>
      fetchSummary(null, signal).then((answer) => {
        onMeta(answer.meta);
        const dp = answer.meta.defaultPeriod;
        if (dp) {
          zoneUsed.current = answer.meta.timeZone;
          replaceLocation(
            reportsPath({ ...locationRef.current, preset: dp.preset, from: dp.from, to: dp.to }),
          );
        }
        return answer;
      }),
    [onMeta],
  );
  const firstRequest = useReportRequest(needsFirst ? 'u8:summary:first' : null, loadFirst);

  const choose = (choice: PeriodChoice): void => {
    zoneUsed.current = timeZone;
    navigate(reportsPath({ ...location, ...choice }));
  };
  const panels: Record<ReportTab, ReactNode> = {
    summary: <SummaryPanel location={location} period={period} onMeta={onMeta} />,
    bottleneck: (
      <AnalyticsPanel kind="bottleneck" location={location} period={period} onMeta={onMeta} />
    ),
    quality: <AnalyticsPanel kind="quality" location={location} period={period} onMeta={onMeta} />,
    'org-comparison': (
      <AnalyticsPanel kind="org-comparison" location={location} period={null} onMeta={onMeta} />
    ),
    'rule-spread': (
      <AnalyticsPanel kind="rule-spread" location={location} period={null} onMeta={onMeta} />
    ),
    // U21 (BR131.4): current state, no period picker - the rule-spread way.
    'plugin-spread': (
      <AnalyticsPanel kind="plugin-spread" location={location} period={null} onMeta={onMeta} />
    ),
  };
  const sample =
    first?.basis === 'sample' && first.from === location.from && first.to === location.to;
  // U41 (BR411.1): the export menu's place in the page head.
  const [exportSlot, setExportSlot] = useState<HTMLSpanElement | null>(null);
  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u8.crumb.dashboard'), href: '/' },
        { text: t('u8.crumb.reports'), href: REPORTS_PATH },
      ]}
    >
      <div data-testid="u8-reports-page">
        <SpaceBetween size="l">
          <PageHeader
            title={t('u8.title')}
            description={t('u8.description')}
            actions={<span data-testid="u8-header-actions" ref={setExportSlot} />}
          />
          {usesPeriod && (
            <Container>
              <PeriodPicker
                preset={location.preset}
                from={location.from}
                to={location.to}
                timeZone={timeZone}
                sample={sample}
                invalid={false}
                onChange={choose}
              />
            </Container>
          )}
          <div data-testid="u8-tabs">
            <ExportSlotContext.Provider value={exportSlot}>
              <Tabs
                ariaLabel={t('u8.tab.label')}
                activeTabId={location.tab}
                onChange={({ detail }) =>
                  navigate(reportsPath({ ...location, tab: detail.activeTabId as ReportTab }))
                }
                tabs={REPORT_TABS.map((id) => ({
                  id,
                  label: t(`u8.tab.${id}`),
                  content:
                    id !== location.tab ? null : needsFirst ? (
                      <>
                        {id === 'summary' && <DisabledExport />}
                        <Status {...firstRequest} />
                      </>
                    ) : (
                      panels[id]
                    ),
                }))}
              />
            </ExportSlotContext.Provider>
          </div>
        </SpaceBetween>
      </div>
    </ShellLayout>
  );
}
