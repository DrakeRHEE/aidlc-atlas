// U33 briefing card (BR339.2, BR339.3, BR333.3, BR334.2, BR334.3; functional-spec.md section 7;
// frontend-components.md; observability-design.md section 3). States:
//   - ready: the card head and [브리핑 만들기];
//   - generating: a named progress line in the card only (the rest of the screen stays usable);
//   - failed: one line per result code and [다시 시도];
//   - done: the summary, the verdict badge, the items, the anomaly notes and the next decisions,
//     each sentence with [근거], and the dropped count;
//   - done + dataChanged: the same with the "data changed" line;
//   - done + pseudonymsKept (U34, BR347.3): one small line that people's names could not be
//     restored (an earlier briefing whose pseudonym table is no longer in server memory);
//   - done + allDropped: "만들지 못함 — 버린 문장 N개" and the anomaly list; no verdict badge.
// The "AI 생성" badge opens a popover with what the checks do and do not cover. Every text is a
// React text child.
// U35 (BR356.1, BR357.1, BR357.2; Q2 A): the head reads `{time} · {model name} · {cost}` - a known
// model id shows its name (shared/briefing-models.ts), the cost shows as '$0.15 (추정)' or
// '비용 모름'; a credentials failure adds a line with a link to the settings screen, and a
// service error a line about the permission, the model access and the Region. No new CSS value.
// U36 (rules.md BR369.1-BR369.5, BR369.8, BR368.6, BR368.7; SG-40-SG-43):
//   - head: the h2 title with the tinted "AI 생성" badge right beside it (Header info); on the
//     right (Header actions, one row) the meta line and [다시 만들기] - never the description;
//     a sample's meta line is "샘플 브리핑 · 바깥 호출 없음";
//   - [다시 만들기] is on when the data changed (regenerate false) or every sentence was dropped
//     (regenerate true); otherwise it is aria-disabled with its reason as the tooltip;
//   - body order: the summary (heading-m text, not a heading), the neutral verdict badge, the
//     numbered items, the anomaly notes, the next decisions, the dropped count (always, 0 too);
//   - a blocked answer is one warning Alert in the card (aria-live polite) with its one action.
// U44 (rules.md BR447.1; security-design.md SD-7): the head level is a property (h2 by default;
// the org card uses 2 too, requester choice A) and the head span carries an id (useId, or the one
// the org line gives, so its region can name the card); the org card's title is '조직 브리핑'.
// U45 (rules.md BR453.5): with the answer's diff, a tinted '새로' badge before each new item and the
// diff line with the collapsed gone items under the items (BriefingDiffLines); without it the card
// stays as it was.
import Alert from '@cloudscape-design/components/alert';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import Popover from '@cloudscape-design/components/popover';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import { useId, useState } from 'react';
import type {
  BriefingSentence as Sentence,
  BriefingState,
  BriefingView,
} from '../../../shared/contracts/index.ts';
import { modelLabel } from '../../../shared/briefing-models.ts';
import { followHandler } from '../../app-shell/router.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { formatDateTime, TintedBadge } from '../../app-shell/visual/index.ts';
import { AnomalySlot } from '../AnomalySlot.tsx';
import type { BriefingPartProps } from '../boundary.tsx';
import { useBriefingT } from './briefing-messages.ts';
import { BriefingDiffLines } from './BriefingDiffLines.tsx';
import { BriefingSentence } from './BriefingSentence.tsx';
import type { BlockedNote } from './use-briefing.ts';

const P = 'u11.briefing.';

/** BR369.4: the four verdicts have their words; an unknown one is shown as it is. */
const VERDICTS: ReadonlySet<string> = new Set(['on-track', 'watch', 'at-risk', 'unclear']);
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
  /** U36 (BR369.8): the warning of the last blocked preview or POST. */
  readonly blocked?: BlockedNote | null;
  /** U44 (BR447.1): the head level (2 by default, the org card's too; 3 stays an option). */
  readonly headingLevel?: 2 | 3;
  /** U44 (SD-7): the head span's id (a region names the card with it); useId() without it. */
  readonly headId?: string;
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

function SentenceList({
  section,
  sentences,
  fresh = [],
}: {
  section: string;
  sentences: readonly Sentence[];
  /** U45 (BR453.5): the places of the new items (the tinted '새로' badge before each). */
  fresh?: readonly number[];
}) {
  const t = useBriefingT();
  const name = t(`${P}section.${section}`);
  if (sentences.length === 0) return null;
  const items = sentences.map((s, i) => {
    const sentence = (
      <BriefingSentence sentence={s} section={name} position={i + 1} testId="briefing-sentence" />
    );
    return (
      <li key={i}>
        {fresh.includes(i) ? (
          <SpaceBetween direction="horizontal" size="xs">
            <TintedBadge text={t(`${P}diff.new`)} testId="briefing-new" />
            {sentence}
          </SpaceBetween>
        ) : (
          sentence
        )}
      </li>
    );
  });
  return (
    <div data-testid={`briefing-${section}`}>
      <Box variant="h3">{name}</Box>
      {section === 'items' ? <ol>{items}</ol> : <ul>{items}</ul>}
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
      <div data-testid="briefing-summary">
        {briefing.summary === null ? (
          <Box data-testid="briefing-summary-dropped">{t(`${P}summary.dropped`)}</Box>
        ) : (
          <Box fontSize="heading-m">
            <BriefingSentence
              sentence={briefing.summary}
              section={summaryName}
              position={1}
              testId="briefing-sentence"
            />
          </Box>
        )}
      </div>
      <div data-testid="briefing-verdict-row">
        <TintedBadge
          text={
            VERDICTS.has(briefing.verdict) ? t(`${P}verdict.${briefing.verdict}`) : briefing.verdict
          }
          meaning="neutral"
          testId="briefing-verdict"
        />
      </div>
      {SECTIONS.flatMap((section) => {
        const list = (
          <SentenceList
            key={section}
            section={section}
            sentences={briefing[section]}
            {...(section === 'items' && briefing.diff ? { fresh: briefing.diff.newItems } : {})}
          />
        );
        // U45 (BR453.5): the diff line and the gone items right under the items.
        return section === 'items' && briefing.diff
          ? [list, <BriefingDiffLines key="diff" diff={briefing.diff} />]
          : [list];
      })}
      <Box variant="small" color="text-body-secondary" data-testid="briefing-dropped">
        {t(`${P}dropped`, { n: briefing.droppedCount })}
      </Box>
    </SpaceBetween>
  );
}

/** BR357.1: the settings screen the credentials guide links to (AC4.3.4). */
export const SETTINGS_HREF = '/settings';
/** U36 (BR369.8): the consent warning's settings place. */
export const CONSENT_HREF = '/settings#briefing';

function Meta({ briefing, sample }: { briefing: BriefingView; sample: boolean }) {
  const t = useBriefingT();
  const { lang } = useShell();
  if (sample) {
    return (
      <Box variant="small" data-testid="briefing-meta">
        {t(`${P}meta.sample`)}
      </Box>
    );
  }
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const cents = briefing.estimatedCostCents;
  const cost =
    typeof cents === 'number'
      ? t(`${P}cost.estimated`, { amount: `$${(cents / 100).toFixed(2)}` })
      : t(`${P}cost.unknown`);
  return (
    <Box variant="small" data-testid="briefing-meta">
      {t(`${P}meta`, {
        time: formatDateTime(briefing.generatedAt, lang, zone),
        model: modelLabel(briefing.model),
        cost,
      })}
    </Box>
  );
}

/** BR369.2, BR368.6: [다시 만들기] of a done card - on, or aria-disabled with its reason. */
function Regenerate({ state, onCreate }: Pick<BriefingCardProps, 'state' | 'onCreate'>) {
  const t = useBriefingT();
  const changed = state.dataChanged === true;
  const again = state.briefing?.allDropped === true && state.regenerateAllowed === true;
  const reason = state.sample ? `${P}regenerate.sample` : `${P}regenerate.not-needed`;
  return (
    <Button
      onClick={() => onCreate(!changed && again)}
      disabled={!changed && !again}
      disabledReason={t(reason)}
      data-testid="briefing-regenerate"
    >
      {t(`${P}regenerate`)}
    </Button>
  );
}

/** BR369.1: the right side of the head - the meta line and [다시 만들기], one row. */
function HeadActions({ state, onCreate }: Pick<BriefingCardProps, 'state' | 'onCreate'>) {
  if (state.state !== 'done' || state.briefing === undefined) return null;
  return (
    <SpaceBetween direction="horizontal" size="xs" alignItems="center">
      <Meta briefing={state.briefing} sample={state.sample} />
      <Regenerate state={state} onCreate={onCreate} />
    </SpaceBetween>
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

/** BR369.8: the warning of a blocked answer and its one action (consent: the settings link). */
function BlockedAlert({ note }: { note: BlockedNote }) {
  const t = useBriefingT();
  const { lang } = useShell();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let text: string;
  if (note.code === 'count-limit') {
    const used = note.usage?.used ?? 0;
    const limit = note.usage?.limit ?? 0;
    const next = note.usage?.nextAt;
    text = t(`${P}blocked.count-limit`, { used, limit });
    if (next !== undefined) {
      text += ` ${t(`${P}blocked.count-limit.next`, { at: formatDateTime(next, lang, zone) })}`;
    }
  } else if (note.code === 'token-limit') {
    text = t(`${P}blocked.token-limit`, {
      n: note.estimatedInputTokens ?? 0,
      limit: note.maxInputTokens ?? 0,
    });
  } else {
    text = t(`${P}blocked.${note.code}`);
  }
  return (
    <div aria-live="polite" data-testid="briefing-blocked" data-code={note.code}>
      <Alert type="warning">
        {text}
        {note.code === 'consent-required' && (
          <>
            {' '}
            <Link
              href={CONSENT_HREF}
              onFollow={followHandler(CONSENT_HREF)}
              data-testid="briefing-consent-link"
            >
              {t(`${P}failed.credentials.link`)}
            </Link>
          </>
        )}
      </Alert>
    </div>
  );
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
          <Box data-testid="briefing-data-changed">{t(`${P}data-changed`)}</Box>
        )}
        {briefing.pseudonymsKept === true && (
          <Box variant="small" data-testid="briefing-pseudonyms-kept">
            {t(`${P}pseudonyms-kept`)}
          </Box>
        )}
        <DoneBody briefing={briefing} scope={props.scope} />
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
  const blocked = props.blocked ?? null;
  const ownId = useId();
  return (
    <div
      data-testid="briefing-card"
      data-state={state.state}
      data-sample={state.sample ? 'true' : 'false'}
    >
      <Announce state={state.state} />
      <Container
        header={
          <Header
            variant={props.headingLevel === 3 ? 'h3' : 'h2'}
            info={<AiBadge />}
            actions={<HeadActions state={state} onCreate={props.onCreate} />}
          >
            <span id={props.headId ?? ownId} tabIndex={-1} data-testid="briefing-head">
              {t(state.scope.kind === 'org' ? `${P}org.title` : `${P}title`)}
            </span>
          </Header>
        }
      >
        <SpaceBetween size="s">
          {props.reloaded && <Box data-testid="briefing-reloaded">{t(`${P}reloaded`)}</Box>}
          {props.postFailed && (
            <Box data-testid="briefing-post-failed">{t(`${P}state.failed`)}</Box>
          )}
          {blocked !== null && <BlockedAlert note={blocked} />}
          <Body {...props} />
        </SpaceBetween>
      </Container>
    </div>
  );
}
