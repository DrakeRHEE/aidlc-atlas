// Intent detail S5 (W18; BR28.4, BR30, BR31, US3.1, US3.2): U1's IntentDetailHeader (reused,
// not copied), then - U11 (BR84, C27) - five tabs kept in the address (?tab=): summary
// (SummaryTab: key numbers, cost, trace summary and version slots), timeline (the
// intent.detail.timeline slot, the Gantt), decisions (the .graph and .feed slots), outputs
// (the .outputs and .documents slots) and trace (the .trace slot, only while a unit fills it).
// The four C5 answers load at once when the page opens and never again on a tab change; the
// tab contents read them from DetailContext. The stage selection, the opened event and the
// opened output live in the address; every move inside the page keeps the open tab, and a tab
// change replaces the history entry and drops ?focus=.
// U38 (BR381.2, AC6.1.1): the intent name is the page head (shared PageHeader h1 with a one-line
// description) above the key-value container, no longer the container's own header.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Grid from '@cloudscape-design/components/grid';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback, useMemo, useState } from 'react';
import { UNASSIGNED_ORG_KEY } from '../../shared/contracts/index.ts';
import { participationSegments } from '../../shared/time-rules/index.ts';
import { useTitleTarget } from '../app-shell/document-title.tsx';
import { useT } from '../app-shell/messages.ts';
import { navigate, replaceLocation, routeParam, useLocationState } from '../app-shell/router.ts';
import { ShellLayout, type Crumb } from '../app-shell/ShellLayout.tsx';
import { IntentDetailHeader } from '../u1-walking-skeleton/IntentDetailHeader.tsx';
import { NumberSlot, useFilledSlots, type SlotId } from '../u3-hierarchy-people/slots.tsx';
import { useRequest } from '../u3-hierarchy-people/use-request.ts';
import { fetchEvents, fetchIntentDetail, fetchOutputs, fetchStages } from './api.ts';
import { DetailContext, useDetail, type DetailData, type Focusable } from './detail-context.tsx';
import { parseDetailQuery, type DetailTab } from './detail-query.ts';
import { DetailTabs } from './DetailTabs.tsx';
import { OutputPanel } from './outputs/OutputPanel.tsx';
import { intentDetailHref, type DetailParams } from './paths.ts';
import { SummaryTab } from './SummaryTab.tsx';
import './u4.css';

const EMPTY_META = { unplacedEvents: 0, brokenDispositions: 0 };
const TRACE_SLOT: readonly SlotId[] = ['intent.detail.trace'];

/** The slots each tab draws below its selection note (BR84.2). */
const TAB_SLOTS: Readonly<Record<Exclude<DetailTab, 'summary'>, readonly SlotId[]>> = {
  timeline: ['intent.detail.timeline'],
  decisions: ['intent.detail.graph', 'intent.detail.feed'],
  outputs: ['intent.detail.outputs', 'intent.detail.documents'],
  trace: ['intent.detail.trace'],
};

/** BR84.4: "<stage> only [clear]" at the head of the decisions and outputs tabs. */
function SelectionNote() {
  const t = useT();
  const detail = useDetail();
  if (!detail || detail.selection.stage === null) return null;
  const { stage, unit } = detail.selection;
  return (
    <div data-testid="u4-selection-note">
      <SpaceBetween direction="horizontal" size="xs" alignItems="center">
        <Box>{t('u4.selection.note', { stage: unit ? `${stage} (${unit})` : stage })}</Box>
        <Button
          variant="inline-link"
          onClick={() => detail.select(null, null)}
          data-testid="u4-selection-clear"
        >
          {t('u4.selection.clear')}
        </Button>
      </SpaceBetween>
    </div>
  );
}

function TabContent({ tab, intentKey }: { tab: DetailTab; intentKey: string }) {
  if (tab === 'summary') return <SummaryTab />;
  return (
    <SpaceBetween size="l">
      {/* The Gantt header shows the selection itself (as the stage table did). */}
      {(tab === 'decisions' || tab === 'outputs') && <SelectionNote />}
      {TAB_SLOTS[tab].map((id) => (
        <NumberSlot key={id} id={id} context={{ intentKey }} />
      ))}
    </SpaceBetween>
  );
}

export function IntentDetailPage() {
  const t = useT();
  const { pathname, params } = useLocationState();
  const intentKey = routeParam(pathname, 1);
  const key = intentKey ?? '';
  const hasTraceSlot = useFilledSlots(TRACE_SLOT).length > 0;
  const loadIntent = useCallback(() => fetchIntentDetail(key), [key]);
  // `now` for open runs is this computer's clock when the stages answer arrived.
  const loadStages = useCallback(
    () => fetchStages(key).then((answer) => ({ answer, now: Date.now() })),
    [key],
  );
  const loadEvents = useCallback(() => fetchEvents(key), [key]);
  const loadOutputs = useCallback(() => fetchOutputs(key), [key]);
  const intent = useRequest(intentKey === null ? null : `intent:${key}`, loadIntent);
  const stages = useRequest(intentKey === null ? null : `stages:${key}`, loadStages);
  const events = useRequest(intentKey === null ? null : `events:${key}`, loadEvents);
  const outputs = useRequest(intentKey === null ? null : `outputs:${key}`, loadOutputs);
  /** The [Open] button the panel returns the focus to (NFR7.10). */
  const [opener, setOpener] = useState<Focusable | null>(null);

  const { tab, focus } = parseDetailQuery(params, hasTraceSlot);
  const stage = params.get('stage');
  const unit = params.get('unit');
  const eventId = params.get('event');
  const outputPath = params.get('output');
  // Every move inside the page keeps the open tab and the focus (BR84.1).
  const go = useCallback(
    (next: Omit<DetailParams, 'tab' | 'focus'>) =>
      navigate(intentDetailHref(key, { tab, ...next, focus })),
    [key, tab, focus],
  );
  const changeTab = useCallback(
    (next: DetailTab) =>
      replaceLocation(
        intentDetailHref(key, { tab: next, stage, unit, event: eventId, output: outputPath }),
      ),
    [key, stage, unit, eventId, outputPath],
  );
  const select = useCallback(
    (s: string | null, u: string | null) => go({ stage: s, unit: u, output: outputPath }),
    [go, outputPath],
  );
  const openEvent = useCallback((id: string) => go({ event: id }), [go]);
  const openOutput = useCallback(
    (path: string, element?: Focusable | null) => {
      setOpener(element ?? (document.activeElement as HTMLElement | null));
      go({ stage, unit, event: eventId, output: path });
    },
    [go, stage, unit, eventId],
  );
  const closeOutput = useCallback(() => {
    go({ stage, unit, event: eventId });
    setTimeout(() => opener?.focus(), 0);
  }, [go, stage, unit, eventId, opener]);

  const stagesValue = stages.stale?.answer ?? null;
  const stagesNow = stages.stale?.now ?? 0;
  const eventsValue = events.stale;
  const segments = useMemo(
    () => participationSegments(stagesValue?.data ?? [], eventsValue?.data ?? [], stagesNow),
    [stagesValue, eventsValue, stagesNow],
  );

  const data: DetailData | null = useMemo(() => {
    if (intentKey === null || stagesValue === null || eventsValue === null) return null;
    return {
      intentKey,
      intent: intent.stale?.data ?? null,
      runs: stagesValue.data,
      checklist: stagesValue.meta.checklist ?? [],
      hasAudit: stagesValue.meta.hasAudit ?? false,
      // U17 (C35): absent in an older answer; the gantt then draws no plugin row.
      pluginStages: stagesValue.meta.pluginStages ?? [],
      events: eventsValue.data,
      eventsMeta: {
        unplacedEvents: eventsValue.meta.unplacedEvents ?? EMPTY_META.unplacedEvents,
        brokenDispositions: eventsValue.meta.brokenDispositions ?? EMPTY_META.brokenDispositions,
      },
      outputs: outputs.stale?.data ?? null,
      now: stagesNow,
      segments,
      selection: { stage, unit: stage ? unit : null },
      eventId,
      outputPath,
      tab,
      focus,
      select,
      openEvent,
      openOutput,
      closeOutput,
    };
  }, [
    intentKey,
    intent.stale,
    stagesValue,
    eventsValue,
    outputs.stale,
    stagesNow,
    segments,
    stage,
    unit,
    eventId,
    outputPath,
    tab,
    focus,
    select,
    openEvent,
    openOutput,
    closeOutput,
  ]);

  const detail = intent.stale?.data ?? null;
  const crumbs: Crumb[] = [{ text: t('u4.crumb.dashboard'), href: '/' }];
  if (detail) {
    crumbs.push({
      text: detail.orgKey === UNASSIGNED_ORG_KEY ? t('u1.tree.unassigned') : detail.orgName,
      href: `/explore?orgKey=${encodeURIComponent(detail.orgKey)}`,
    });
    crumbs.push({
      text: detail.projectName,
      href: `/projects/${encodeURIComponent(detail.projectKey)}`,
    });
    crumbs.push({ text: detail.spaceName, href: `/spaces/${encodeURIComponent(detail.spaceKey)}` });
    crumbs.push({ text: detail.label, href: pathname });
  }

  const notFound = intentKey === null || intent.notFound || stages.notFound;
  // U14 (BR99.2, AC7.3.2): "<intent> · 인텐트 — AIDLC Atlas" once the name is here.
  useTitleTarget(notFound ? null : (intent.value?.data.label ?? null));
  const main = (
    <SpaceBetween size="l">
      {detail && (
        <IntentDetailHeader intent={detail} pageDescription={t('u4.detail.description')} />
      )}
      <DetailTabs
        tab={tab}
        hasTraceSlot={hasTraceSlot}
        onChange={changeTab}
        content={(open) => <TabContent tab={open} intentKey={key} />}
      />
    </SpaceBetween>
  );
  return (
    <ShellLayout breadcrumbs={crumbs}>
      <div data-testid="u4-intent-detail" aria-busy={data === null && !notFound}>
        {notFound ? (
          <Box data-testid="u4-not-found">{t('u4.notFound')}</Box>
        ) : data === null ? (
          <Box>{t('u4.loading')}</Box>
        ) : (
          <DetailContext.Provider value={data}>
            {/* One Grid either way, so the main column (and the [Open] button that gets the
                focus back) stays mounted when the panel opens or closes. */}
            <Grid
              gridDefinition={
                outputPath
                  ? [{ colspan: { default: 12, l: 7 } }, { colspan: { default: 12, l: 5 } }]
                  : [{ colspan: 12 }]
              }
            >
              {main}
              {outputPath ? (
                <OutputPanel
                  intentKey={key}
                  path={outputPath}
                  outputPaths={data.outputs?.paths ?? []}
                  tab={tab}
                  onClose={data.closeOutput}
                />
              ) : null}
            </Grid>
          </DetailContext.Provider>
        )}
      </div>
    </ShellLayout>
  );
}
