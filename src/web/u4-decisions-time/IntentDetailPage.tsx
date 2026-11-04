// Intent detail S5 (W18; BR28.4, BR30, BR31, US3.1, US3.2): U1's IntentDetailHeader (reused,
// not copied), the summary line (elapsed and wait of the finished stage runs, BR28.4), then the
// slots in the order of logical-components.md: intent.detail.version (U6), .timeline, .graph,
// .feed, .outputs (U4) and .documents (U6). The four C5 answers load at once; the C12
// computation runs once per answer set (useMemo, now = this computer's clock). The stage
// selection, the opened event and the opened output live in the address.
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import Grid from '@cloudscape-design/components/grid';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback, useMemo, useState } from 'react';
import { UNASSIGNED_ORG_KEY } from '../../shared/contracts/index.ts';
import { intentTotal, participationSegments } from '../../shared/time-rules/index.ts';
import { useT } from '../app-shell/messages.ts';
import { navigate, routeParam, useLocationState } from '../app-shell/router.ts';
import { ShellLayout, type Crumb } from '../app-shell/ShellLayout.tsx';
import { IntentDetailHeader } from '../u1-walking-skeleton/IntentDetailHeader.tsx';
import { NumberSlot, type SlotId } from '../u3-hierarchy-people/slots.tsx';
import { useRequest } from '../u3-hierarchy-people/use-request.ts';
import { fetchEvents, fetchIntentDetail, fetchOutputs, fetchStages } from './api.ts';
import { DetailContext, type DetailData, type Focusable } from './detail-context.tsx';
import { elapsedText } from './format.ts';
import { OutputPanel } from './outputs/OutputPanel.tsx';
import { intentDetailHref } from './paths.ts';
import './u4.css';

const SLOT_ORDER: readonly SlotId[] = [
  'intent.detail.version',
  'intent.detail.timeline',
  'intent.detail.graph',
  'intent.detail.feed',
  'intent.detail.outputs',
  'intent.detail.documents',
];

const EMPTY_META = { unplacedEvents: 0, brokenDispositions: 0 };

export function IntentDetailPage() {
  const t = useT();
  const { pathname, params } = useLocationState();
  const intentKey = routeParam(pathname, 1);
  const key = intentKey ?? '';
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

  const stage = params.get('stage');
  const unit = params.get('unit');
  const eventId = params.get('event');
  const outputPath = params.get('output');
  const go = useCallback(
    (next: {
      stage?: string | null;
      unit?: string | null;
      event?: string | null;
      output?: string | null;
    }) => navigate(intentDetailHref(key, next)),
    [key],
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
  const computed = useMemo(() => {
    const runs = stagesValue?.data ?? [];
    const list = eventsValue?.data ?? [];
    return {
      now: stagesNow,
      segments: participationSegments(runs, list, stagesNow),
      total: intentTotal(runs, stagesNow),
    };
  }, [stagesValue, eventsValue, stagesNow]);

  const data: DetailData | null = useMemo(() => {
    if (intentKey === null || stagesValue === null || eventsValue === null) return null;
    return {
      intentKey,
      intent: intent.stale?.data ?? null,
      runs: stagesValue.data,
      checklist: stagesValue.meta.checklist ?? [],
      hasAudit: stagesValue.meta.hasAudit ?? false,
      events: eventsValue.data,
      eventsMeta: {
        unplacedEvents: eventsValue.meta.unplacedEvents ?? EMPTY_META.unplacedEvents,
        brokenDispositions: eventsValue.meta.brokenDispositions ?? EMPTY_META.brokenDispositions,
      },
      outputs: outputs.stale?.data ?? null,
      now: computed.now,
      segments: computed.segments,
      selection: { stage, unit: stage ? unit : null },
      eventId,
      outputPath,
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
    computed,
    stage,
    unit,
    eventId,
    outputPath,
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
  const main = (
    <SpaceBetween size="l">
      {detail && <IntentDetailHeader intent={detail} />}
      {data && (
        <div data-testid="u4-summary">
          <Container>
            <KeyValuePairs
              columns={1}
              items={[
                {
                  label: t('u4.summary.title'),
                  value: (
                    <SpaceBetween size="xxs">
                      <Box variant="awsui-value-large" data-testid="u4-summary-value">
                        {data.hasAudit
                          ? elapsedText(t, computed.total.elapsedHours, computed.total.waitHours)
                          : t('u4.hours.none')}
                      </Box>
                      <Box variant="small">{t('u4.summary.note')}</Box>
                    </SpaceBetween>
                  ),
                },
              ]}
            />
          </Container>
        </div>
      )}
      {SLOT_ORDER.map((id) => (
        <NumberSlot key={id} id={id} context={{ intentKey: key }} />
      ))}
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
