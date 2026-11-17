// U33 briefing card (BR339.2, BR339.3, BR333.3, BR334.2, BR334.3; functional-spec.md section 7;
// frontend-components.md; observability-design.md section 3). The basic card - U36 sets its final
// size and spacing. States:
//   - ready: the card head and [브리핑 만들기];
//   - generating: a named progress line in the card only (the rest of the screen stays usable);
//   - failed: one line per result code and [다시 시도];
//   - done: the verdict badge, the summary (or the "summary removed" line), the items, the anomaly
//     notes and the next decisions, each sentence with [근거], the dropped count, time and model;
//   - done + dataChanged: the same with the "data changed" line and [브리핑 만들기];
//   - done + pseudonymsKept (U34, BR347.3): one small line that people's names could not be
//     restored (an earlier briefing whose pseudonym table is no longer in server memory);
//   - done + allDropped: "만들지 못함 — 버린 문장 N개", the anomaly list and [다시 만들기]; no
//     verdict badge.
// The "AI 생성" badge opens a popover with what the checks do and do not cover. Colours come from
// the U38 badge meanings only; every text is a React text child.
// U35 (BR356.1, BR357.1, BR357.2; Q2 A): the head reads `{time} · {model name} · {cost}` - a known
// model id shows its name (shared/briefing-models.ts), the cost shows as '$0.15 (추정)' or
// '비용 모름'; a credentials failure adds a line with a link to the settings screen, and a
// service error a line about the permission, the model access and the Region. No new CSS value.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import Popover from '@cloudscape-design/components/popover';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import { useState } from 'react';
import type {
  BriefingSentence as Sentence,
  BriefingState,
  BriefingView,
} from '../../../shared/contracts/index.ts';
import { modelLabel } from '../../../shared/briefing-models.ts';
import { followHandler } from '../../app-shell/router.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { formatDateTime, TintedBadge, type SemanticMeaning } from '../../app-shell/visual/index.ts';
import { AnomalySlot } from '../AnomalySlot.tsx';
import type { BriefingPartProps } from '../boundary.tsx';
import { useBriefingT } from './briefing-messages.ts';
import { BriefingSentence } from './BriefingSentence.tsx';

const P = 'u11.briefing.';

/** BR339.2: the verdict's badge meaning; an unknown verdict is drawn neutral. */
const VERDICT_MEANINGS: Readonly<Record<string, SemanticMeaning>> = {
  'on-track': 'verdict.met',
  watch: 'verdict.unverified',
  'at-risk': 'verdict.not-met',
  unclear: 'neutral',
};
const KNOWN_FAILURES = new Set([
  'refusal',
  'timeout',
  'credentials',
  'invalid-output',
  'service-error',
]);
const SECTIONS = ['items', 'anomalyNotes', 'nextDecisions'] as const;

export interface BriefingCardProps {
  readonly state: BriefingState;
  readonly scope: BriefingPartProps['scope'];
  readonly reloaded: boolean;
  readonly postFailed: boolean;
  onCreate(regenerate: boolean): void;
}

function AiBadge() {
  const t = useBriefingT();
  return (
    <Popover
      triggerType="text"
      size="medium"
      position="bottom"
      dismissButton={false}
      content={<span data-testid="briefing-ai-about">{t(`${P}ai.about`)}</span>}
    >
      <TintedBadge text={t(`${P}ai.badge`)} testId="briefing-ai-badge" />
    </Popover>
  );
}

function SentenceList({ section, sentences }: { section: string; sentences: readonly Sentence[] }) {
  const t = useBriefingT();
  const name = t(`${P}section.${section}`);
  if (sentences.length === 0) return null;
  return (
    <div data-testid={`briefing-${section}`}>
      <Box variant="h3">{name}</Box>
      <ul>
        {sentences.map((s, i) => (
          <li key={i}>
            <BriefingSentence
              sentence={s}
              section={name}
              position={i + 1}
              testId="briefing-sentence"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function DoneBody({
  briefing,
  scope,
}: {
  briefing: BriefingView;
  scope: BriefingPartProps['scope'];
}) {
  const t = useBriefingT();
  if (briefing.allDropped) {
    return (
      <SpaceBetween size="s">
        <Box data-testid="briefing-all-dropped">
          {t(`${P}all-dropped`, { n: briefing.droppedCount })}
        </Box>
        <AnomalySlot scope={scope} />
      </SpaceBetween>
    );
  }
  const summaryName = t(`${P}section.summary`);
  return (
    <SpaceBetween size="s">
      <div data-testid="briefing-verdict-row">
        <TintedBadge
          text={
            hasVerdict(briefing.verdict) ? t(`${P}verdict.${briefing.verdict}`) : briefing.verdict
          }
          meaning={VERDICT_MEANINGS[briefing.verdict] ?? 'neutral'}
          testId="briefing-verdict"
        />
      </div>
      <div data-testid="briefing-summary">
        <Box variant="h3">{summaryName}</Box>
        {briefing.summary === null ? (
          <Box data-testid="briefing-summary-dropped">{t(`${P}summary.dropped`)}</Box>
        ) : (
          <BriefingSentence
            sentence={briefing.summary}
            section={summaryName}
            position={1}
            testId="briefing-sentence"
          />
        )}
      </div>
      {SECTIONS.map((section) => (
        <SentenceList key={section} section={section} sentences={briefing[section]} />
      ))}
      {briefing.droppedCount > 0 && (
        <Box data-testid="briefing-dropped">{t(`${P}dropped`, { n: briefing.droppedCount })}</Box>
      )}
    </SpaceBetween>
  );
}

const hasVerdict = (verdict: string): boolean => Object.hasOwn(VERDICT_MEANINGS, verdict);

/** BR357.1: the settings screen the credentials guide links to (AC4.3.4). */
export const SETTINGS_HREF = '/settings';

function Meta({ briefing }: { briefing: BriefingView }) {
  const t = useBriefingT();
  const { lang } = useShell();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const cents = briefing.estimatedCostCents;
  const cost =
    typeof cents === 'number'
      ? t(`${P}cost.estimated`, { amount: `$${(cents / 100).toFixed(2)}` })
      : t(`${P}cost.unknown`);
  return (
    <span data-testid="briefing-meta">
      {t(`${P}meta`, {
        time: formatDateTime(briefing.generatedAt, lang, zone),
        model: modelLabel(briefing.model),
        cost,
      })}
    </span>
  );
}

/** BR357.2: the extra line of the credentials and the service-error failures. */
function FailureGuide({ code }: { code: string }) {
  const t = useBriefingT();
  if (code === 'credentials') {
    return (
      <Box data-testid="briefing-guide-credentials">
        {t(`${P}failed.credentials.guide`)}{' '}
        <Link
          href={SETTINGS_HREF}
          onFollow={followHandler(SETTINGS_HREF)}
          data-testid="briefing-settings-link"
        >
          {t(`${P}failed.credentials.link`)}
        </Link>
      </Box>
    );
  }
  if (code === 'service-error') {
    return (
      <Box data-testid="briefing-guide-service-error">{t(`${P}failed.service-error.guide`)}</Box>
    );
  }
  return null;
}

function Body(props: BriefingCardProps) {
  const t = useBriefingT();
  const { state, onCreate } = props;
  if (state.state === 'generating') {
    return (
      <div data-testid="briefing-generating">
        <StatusIndicator type="loading">{t(`${P}generating`)}</StatusIndicator>
      </div>
    );
  }
  if (state.state === 'failed') {
    const code = state.outcome?.code ?? 'service-error';
    const known = KNOWN_FAILURES.has(code) ? code : 'service-error';
    return (
      <SpaceBetween size="xs">
        <SpaceBetween size="xs" direction="horizontal" alignItems="center">
          <Box data-testid={`briefing-failed-${known}`}>{t(`${P}failed.${known}`)}</Box>
          <Button onClick={() => onCreate(false)} data-testid="briefing-retry">
            {t(`${P}retry`)}
          </Button>
        </SpaceBetween>
        <FailureGuide code={known} />
      </SpaceBetween>
    );
  }
  if (state.state === 'done' && state.briefing !== undefined) {
    const { briefing } = state;
    return (
      <SpaceBetween size="s">
        {state.dataChanged === true && (
          <SpaceBetween size="xs" direction="horizontal" alignItems="center">
            <Box data-testid="briefing-data-changed">{t(`${P}data-changed`)}</Box>
            <Button onClick={() => onCreate(false)} data-testid="briefing-create">
              {t(`${P}create`)}
            </Button>
          </SpaceBetween>
        )}
        {briefing.pseudonymsKept === true && (
          <Box variant="small" data-testid="briefing-pseudonyms-kept">
            {t(`${P}pseudonyms-kept`)}
          </Box>
        )}
        <DoneBody briefing={briefing} scope={props.scope} />
        {briefing.allDropped && state.dataChanged !== true && (
          <Button
            onClick={() => onCreate(true)}
            disabled={state.regenerateAllowed !== true}
            data-testid="briefing-regenerate"
          >
            {t(`${P}regenerate`)}
          </Button>
        )}
      </SpaceBetween>
    );
  }
  return (
    <Button onClick={() => onCreate(false)} data-testid="briefing-create">
      {t(`${P}create`)}
    </Button>
  );
}

/**
 * Review R-07: a polite live region that says when a briefing this card was making is done or
 * failed. It speaks only after the card has shown generating, so opening a page with a cached
 * briefing announces nothing.
 */
function Announce({ state }: { state: BriefingState['state'] }) {
  const t = useBriefingT();
  const [seen, setSeen] = useState(state === 'generating');
  if (state === 'generating' && !seen) setSeen(true);
  const text =
    seen && state === 'done'
      ? t(`${P}announce.done`)
      : seen && state === 'failed'
        ? t(`${P}announce.failed`)
        : '';
  return (
    <div
      role="status"
      aria-live="polite"
      className="atlas-visually-hidden"
      data-testid="briefing-announce"
    >
      {text}
    </div>
  );
}

export function BriefingCard(props: BriefingCardProps) {
  const t = useBriefingT();
  const { state } = props;
  const briefing = state.state === 'done' ? state.briefing : undefined;
  return (
    <div data-testid="briefing-card" data-state={state.state}>
      <Announce state={state.state} />
      <Container
        header={
          <Header
            variant="h2"
            description={briefing === undefined ? undefined : <Meta briefing={briefing} />}
            actions={<AiBadge />}
          >
            {t(`${P}title`)}
          </Header>
        }
      >
        <SpaceBetween size="s">
          {props.reloaded && <Box data-testid="briefing-reloaded">{t(`${P}reloaded`)}</Box>}
          {props.postFailed && (
            <Box data-testid="briefing-post-failed">{t(`${P}state.failed`)}</Box>
          )}
          <Body {...props} />
        </SpaceBetween>
      </Container>
    </div>
  );
}
