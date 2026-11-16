// Decision feed (BR30.2, BR30.3, US2.10, NFR1.43, NFR7.10, NFR2.25): the events in time order
// (questions and awaiting-approval marks left out, answer records kept), 200 rows at a time,
// filtered by kind and person and by the stage selection. A row opens (Enter) to the recorded
// question, options, answer, change request, finding dispositions with a link to the review
// copy, review verdict and related outputs. Every recorded text is a React text child; the
// two characters '\n' show as line breaks. ?event= opens and scrolls to one event.
// U11 (BR87.1, FeedFilter): a SegmentedControl "사람 결정만" (default) / "전체 보기" filters
// with the shared isHumanDecision, without asking the server again, together with the kind,
// person and stage filters; a ?event= row that is not a person's decision opens "전체 보기".
// U14 (BR102.1, BR104.1, BR101.2): the row header shows the kind badge, the person's avatar
// and the relative time (no focusable element inside the expand button); the opened row
// starts with the absolute time.
// U27 (BR251.1-BR251.5, NFR1.271): consecutive alike events (kind, stage, unit, person) fold
// into one FeedGroupRow, worked out once per event list from feed-groups.ts - never again when
// a filter changes. The filters show or hide whole lines (a group when one member passes), the
// pages count shown lines, and a ?event= target inside a group opens that group and its row.
import Alert from '@cloudscape-design/components/alert';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import FormField from '@cloudscape-design/components/form-field';
import Header from '@cloudscape-design/components/header';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import SegmentedControl from '@cloudscape-design/components/segmented-control';
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  dispositionKind,
  FEED_PAGE_SIZE,
  type DecisionEvent,
  type DecisionKind,
} from '../../../shared/contracts/index.ts';
import { isHumanDecision } from '../../../shared/time-rules/index.ts';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../../app-shell/messages.ts';
import { RelativeTime } from '../../app-shell/visual/index.ts';
import { DecisionKind as KindBadge, DecisionPerson } from '../DecisionKind.tsx';
import { inSelection, useDetail } from '../detail-context.tsx';
import { localDateTime, MultilineText, personName, stageText, visualLang } from '../format.ts';
import { buildFeedLines, lineIndexOf, lineShown } from './feed-groups.ts';
import { FeedGroupRow } from './FeedGroupRow.tsx';

const FEED_KINDS: readonly DecisionKind[] = [
  'answer',
  'approved',
  'changes-requested',
  'finding-disposition',
  'review',
  'answer-record',
];
const ALL = '__all__';

export const feedRowId = (eventId: string): string =>
  `u4-feed-${eventId.replace(/[^A-Za-z0-9_-]/g, '_')}`;

function EventBody({ event }: { event: DecisionEvent }) {
  const t = useT();
  const detail = useDetail();
  const reviews =
    detail?.outputs?.groups
      .filter((g) => g.stage === event.stage && (event.unit === null || g.unit === event.unit))
      .flatMap((g) => g.reviews) ?? [];
  const items: Array<{ label: string; value: ReactNode }> = [];
  if (event.questionText)
    items.push({
      label: t('u4.feed.question'),
      value: <MultilineText text={event.questionText} />,
    });
  if (event.options.length > 0) {
    items.push({
      label: t('u4.feed.options'),
      value: (
        <ul className="u4-plain-list">
          {event.options.map((o, i) => (
            <li key={i}>{o}</li>
          ))}
        </ul>
      ),
    });
  }
  if (event.answerText && event.kind !== 'answer-record') {
    items.push({ label: t('u4.feed.answer'), value: <MultilineText text={event.answerText} /> });
  }
  if (event.feedback)
    items.push({ label: t('u4.feed.feedback'), value: <MultilineText text={event.feedback} /> });
  if (event.verdict) {
    items.push({
      label: t('u4.feed.verdict'),
      value: `${event.verdict}${event.iteration !== null ? ` · ${t('u4.feed.iteration', { n: event.iteration })}` : ''}`,
    });
  }
  return (
    <SpaceBetween size="s">
      {/* U14 (BR101.2): the absolute time as the first line of the opened row. */}
      <Box variant="small" data-testid="u4-feed-time">
        {localDateTime(event.occurredAt, visualLang(t))}
      </Box>
      {event.subkind === 'autonomous' && <Box variant="small">{t('u4.feed.autonomous')}</Box>}
      {items.length > 0 && <KeyValuePairs columns={1} items={items} />}
      {event.findingDispositions.length > 0 && event.kind === 'finding-disposition' && (
        <div data-testid="u4-feed-dispositions">
          <Box variant="h5">{t('u4.feed.dispositions')}</Box>
          <ul className="u4-plain-list">
            {event.findingDispositions.map((d, i) => {
              const kind = dispositionKind(d.status);
              return (
                <li key={`${d.findingId}-${i}`} data-testid="u4-feed-disposition">
                  {d.findingId}: {kind ? t(`u4.disposition.${kind}`) : d.status}
                  {d.severity ? ` · ${t('u4.feed.severity', { severity: d.severity })}` : ''}
                  {d.note ? ` · ${d.note}` : ''}
                </li>
              );
            })}
          </ul>
          {reviews.length > 0 && (
            <SpaceBetween direction="horizontal" size="xs">
              {reviews.map((r) => (
                <Button
                  key={r.path}
                  variant="inline-link"
                  onClick={() => detail?.openOutput(r.path, null)}
                  data-testid="u4-feed-review-copy"
                >
                  {t('u4.feed.reviewCopy')} ({r.name})
                </Button>
              ))}
            </SpaceBetween>
          )}
        </div>
      )}
      {event.dispositionsRaw && (
        <div data-testid="u4-feed-dispositions-raw">
          <Box variant="h5">{t('u4.feed.dispositionsRaw')}</Box>
          <Box variant="code">{event.dispositionsRaw}</Box>
        </div>
      )}
      {event.relatedOutputs.length > 0 && (
        <div>
          <Box variant="h5">{t('u4.feed.related')}</Box>
          <SpaceBetween direction="horizontal" size="xs">
            {event.relatedOutputs.map((path) => (
              <Button
                key={path}
                variant="inline-link"
                onClick={() => detail?.openOutput(path, null)}
              >
                {path.split('/').pop()}
              </Button>
            ))}
          </SpaceBetween>
        </div>
      )}
    </SpaceBetween>
  );
}

/**
 * U14 (BR102.1, BR104.1, BR101.2): the row header inside the expand button - the kind badge
 * with its full name (D with its count), the person's avatar and name, the relative time with
 * the absolute time as screen reader text, and the stage. Only pictures and text: the button
 * holds no focusable element, and its name carries the same facts as the earlier text header.
 */
function RowHeader({ event: e }: { event: DecisionEvent }) {
  const t = useT();
  // U40 (BR404.4, SG-6, SG-38): badge -> person -> stage (secondary colour) -> time at the end,
  // on a four-column grid; the wrapper's normal weight undoes Cloudscape's bold header text.
  return (
    <Box fontWeight="normal" display="inline">
      <span className="u4-feed-head" data-testid="u4-feed-head">
        {e.kind === 'answer-record' ? (
          <span>{t('u4.feed.answerRecord', { text: e.answerText ?? '' })}</span>
        ) : (
          <KindBadge event={e} />
        )}
        <DecisionPerson event={e} />
        <Box variant="span" color="text-body-secondary">
          {stageText(t, e.stage, e.unit)}
        </Box>
        <Box variant="span" color="text-body-secondary">
          <RelativeTime instant={e.occurredAt} focusable={false} />
        </Box>
      </span>
    </Box>
  );
}

export type FeedScope = 'human' | 'all';

export function DecisionFeed() {
  const t = useT();
  const detail = useDetail();
  const [kind, setKind] = useState<string>(ALL);
  const [person, setPerson] = useState<string>(ALL);
  const [limit, setLimit] = useState(FEED_PAGE_SIZE);
  /** U11 (BR87.1): the person's choice; null = the default for this opening. */
  const [chosenScope, setChosenScope] = useState<FeedScope | null>(null);
  /** Rows the person opened or closed; the ?event= row starts open. */
  const [toggled, setToggled] = useState<ReadonlyMap<string, boolean>>(new Map());
  const target = detail?.eventId ?? null;
  // BR87.1: people's decisions only by default; a ?event= row that is not one opens "all"
  // so the target row is always shown (BR30.3).
  const targetEvent =
    target === null ? undefined : detail?.events.find((e) => e.eventId === target);
  const scope: FeedScope =
    chosenScope ?? (targetEvent && !isHumanDecision(targetEvent) ? 'all' : 'human');

  // U27 (NFR1.271): the lines depend on the event list only, so a filter never regroups them.
  const events = detail?.events;
  const lines = useMemo(() => buildFeedLines(events), [events]);
  const selection = detail?.selection;
  const rows = useMemo(
    () =>
      lines.filter((line) =>
        lineShown(
          line,
          (e) =>
            (scope === 'all' || isHumanDecision(e)) &&
            (target !== null || !selection || inSelection(selection, e.stage, e.unit)) &&
            (kind === ALL || e.kind === kind) &&
            (person === ALL || e.personKey === person),
        ),
      ),
    [lines, selection, kind, person, target, scope],
  );
  // BR251.5: the target's place is the shown line that holds it.
  const targetIndex = lineIndexOf(rows, target);
  // The ?event= row is always among the rows shown (BR30.3).
  const shown =
    targetIndex >= 0
      ? Math.max(limit, Math.ceil((targetIndex + 1) / FEED_PAGE_SIZE) * FEED_PAGE_SIZE)
      : limit;
  const isOpen = (id: string): boolean => toggled.get(id) ?? id === target;
  const toggle = (id: string, open: boolean) =>
    setToggled((current) => new Map(current).set(id, open));
  const row = (e: DecisionEvent) => (
    <div
      key={e.eventId}
      id={feedRowId(e.eventId)}
      data-testid="u4-feed-row"
      data-event-id={e.eventId}
    >
      <ExpandableSection
        headerText={<RowHeader event={e} />}
        expanded={isOpen(e.eventId)}
        onChange={({ detail: d }) => toggle(e.eventId, d.expanded)}
      >
        <EventBody event={e} />
      </ExpandableSection>
    </div>
  );

  useEffect(() => {
    if (target === null || targetIndex < 0) return undefined;
    const timer = setTimeout(() => {
      document.getElementById(feedRowId(target))?.scrollIntoView?.({ block: 'center' });
    }, 0);
    return () => clearTimeout(timer);
  }, [target, targetIndex]);

  if (!detail) return null;
  const people = [
    ...new Map(
      detail.events
        .filter((e) => e.letter !== null && e.actorKind !== 'agent')
        .map((e) => [e.personKey, e]),
    ).values(),
  ];
  const kindOptions: SelectProps.Option[] = [
    { value: ALL, label: t('u4.feed.all') },
    ...FEED_KINDS.map((k) => ({ value: k, label: t(`u4.kind.${k}`) })),
  ];
  const personOptions: SelectProps.Option[] = [
    { value: ALL, label: t('u4.feed.all') },
    ...people.map((e) => ({ value: e.personKey, label: personName(t, e) })),
  ];
  const { unplacedEvents, brokenDispositions } = detail.eventsMeta;
  return (
    <div data-testid="u4-feed">
      <Container
        header={
          <Header
            variant="h2"
            description={
              unplacedEvents + brokenDispositions > 0
                ? t('u4.feed.meta', { unplaced: unplacedEvents, broken: brokenDispositions })
                : undefined
            }
          >
            {t('u4.feed.title')}
          </Header>
        }
      >
        <SpaceBetween size="m">
          <SegmentedControl
            label={t('u4.feed.scope')}
            selectedId={scope}
            onChange={({ detail: d }) => setChosenScope(d.selectedId === 'all' ? 'all' : 'human')}
            options={[
              { id: 'human', text: t('u4.feed.scope.human') },
              { id: 'all', text: t('u4.feed.scope.all') },
            ]}
            data-testid="u4-feed-scope"
          />
          <SpaceBetween direction="horizontal" size="m">
            <FormField label={t('u4.feed.kind')}>
              <Select
                selectedOption={kindOptions.find((o) => o.value === kind) ?? null}
                options={kindOptions}
                onChange={({ detail: d }) => setKind(d.selectedOption.value ?? ALL)}
                data-testid="u4-feed-kind"
              />
            </FormField>
            <FormField label={t('u4.feed.person')}>
              <Select
                selectedOption={personOptions.find((o) => o.value === person) ?? null}
                options={personOptions}
                onChange={({ detail: d }) => setPerson(d.selectedOption.value ?? ALL)}
                data-testid="u4-feed-person"
              />
            </FormField>
          </SpaceBetween>
          {target !== null && targetIndex < 0 && (
            <Alert type="info" data-testid="u4-feed-not-found">
              {t('u4.feed.notFound')}
            </Alert>
          )}
          {rows.length === 0 ? (
            // U28 (BR263.2): today's wording is the kit's title, plus one line of description.
            <LazyEmptyState
              place="decisions.feed"
              fallback={t('u4.feed.empty')}
              testId="u4-feed-empty"
            />
          ) : (
            <div>
              {rows.slice(0, shown).map((line) => {
                if (line.type === 'single') return row(line.event);
                // BR251.4: the group's open state is kept under its first eventId; a group that
                // holds the ?event= target starts open.
                const id = `group:${line.key}`;
                const open =
                  toggled.get(id) ??
                  (target !== null && line.events.some((e) => e.eventId === target));
                return (
                  <FeedGroupRow
                    key={id}
                    group={line}
                    expanded={open}
                    onToggle={() => toggle(id, !open)}
                  >
                    {line.events.map(row)}
                  </FeedGroupRow>
                );
              })}
              {rows.length > shown && (
                <Button onClick={() => setLimit(shown + FEED_PAGE_SIZE)} data-testid="u4-feed-more">
                  {t('u4.feed.more')}
                </Button>
              )}
            </div>
          )}
        </SpaceBetween>
      </Container>
    </div>
  );
}
