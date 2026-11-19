// U33 briefing state hook (C50, C52; frontend-components.md section 2; reliability-design.md
// section 1; NFR6.331):
//   - GET through the U30 useResource (key `briefing:` + scope + lang); a new snapshot asks again;
//   - while the state is generating, one more GET every second (a timer per answer, cleared when
//     the state changes or the place goes away); nothing is asked while ready, done, failed or off;
//   - create() POSTs the current pack hash; its answer (202 generating or 200 done) shows at once;
//     409 pack-changed asks the state again and shows the "reloaded" line, 409
//     regenerate-not-needed asks again only; any other failure stays inside the place;
//   - a failure logs only `u11-briefing-failed` and the error name (the useResource rule).
// U36 (rules.md BR364.1, BR364.3, BR365.3, BR369.7, BR369.8; C51; logical-components.md LC-17):
//   - in real mode and the simulation create() asks the preview first: a running job of the same
//     scope asks the state again (no modal); a blocked answer is kept as the card's warning (and a
//     `disabled` one asks the state again); otherwise the preview opens the modal;
//   - send() POSTs the preview's pack hash; a 409 pack-changed opens a new preview once, then says
//     the data changed; a blocked POST answer becomes the warning; cancel() sends nothing;
//   - the warning stays until a newer state answer is generating or done (GET never answers
//     blocked); sample mode POSTs at once (no preview, BR368.2).
// U44 (rules.md BR446.5, BR446.6; logical-components.md LC-16): the scope `{ org: true }` asks
// `scope=org` (state and preview) and POSTs `scope: 'org'`; its resource key is that path. A
// failed org request logs nothing (the dashboard line just keeps the team link).
import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BriefingBlockCode,
  BriefingLang,
  BriefingPreview,
  BriefingState,
  BriefingUsage,
} from '../../../shared/contracts/index.ts';
import { ApiClientError, apiGet, apiSend } from '../../api/client.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { useResource } from '../../app-shell/use-resource.ts';
import type { BriefingPartProps } from '../boundary.tsx';

/** frontend-components.md section 2: the polling interval while generating. */
export const POLL_MS = 1_000;

/** A briefing scope: a team, an intent, or (U44) the whole organization. */
export type BriefingScope = NonNullable<BriefingPartProps['scope']> | { readonly org: true };
type Scope = BriefingScope;

/** The C50 path of a scope and language. */
export function briefingPath(scope: Scope, lang: BriefingLang): string {
  const key =
    'org' in scope
      ? 'scope=org'
      : 'spaceKey' in scope
        ? `spaceKey=${encodeURIComponent(scope.spaceKey)}`
        : `intentKey=${encodeURIComponent(scope.intentKey)}`;
  return `/briefings?${key}&lang=${lang}`;
}

/** U36 C51: the preview path of the same scope and language. */
export const previewPath = (scope: Scope, lang: BriefingLang): string =>
  briefingPath(scope, lang).replace('/briefings?', '/briefings/preview?');

/** U36 (BR369.8): a blocked answer as the card shows it. */
export interface BlockedNote {
  readonly code: BriefingBlockCode;
  readonly usage?: BriefingUsage;
  readonly estimatedInputTokens?: number;
  readonly maxInputTokens?: number;
}

/** U36 (BR364.3): the preview modal - asking, shown, or failed. */
export type PreviewUi =
  | { readonly kind: 'loading' }
  | { readonly kind: 'shown'; readonly data: BriefingPreview }
  | { readonly kind: 'failed' };

export interface BriefingHook {
  /** The latest known state, null while the first answer is on its way. */
  readonly state: BriefingState | null;
  /** The state request failed (the place shows the anomaly list and a retry line). */
  readonly failed: boolean;
  /** A POST failed for another reason than 409. */
  readonly postFailed: boolean;
  /** The data changed under a POST and the state was asked again. */
  readonly reloaded: boolean;
  /** U36: the warning of the last blocked preview or POST (null when there is none). */
  readonly blocked: BlockedNote | null;
  /** U36: the preview modal (null when closed). */
  readonly preview: PreviewUi | null;
  /** U36: grows by one each time a send was accepted (the place moves the focus to the head). */
  readonly sent: number;
  create(regenerate: boolean): void;
  send(): void;
  cancel(): void;
  reload(): void;
}

interface Shown {
  readonly path: string;
  /** The useResource answer this one was laid over (a new answer replaces it). */
  readonly base: BriefingState | null;
  readonly value: BriefingState;
}

interface Held<T> {
  readonly path: string;
  readonly base: BriefingState | null;
  readonly value: T;
}

/** The open modal with what its send needs: regenerate, and whether it is the one retry. */
type OpenPreview = Held<PreviewUi> & { readonly regenerate: boolean; readonly retried: boolean };

const reasonOf = (err: unknown): unknown =>
  err instanceof ApiClientError && err.status === 409 ? err.details.reason : null;

const noteOfState = (s: BriefingState): BlockedNote | null => {
  if (s.state !== 'blocked' || s.outcome === undefined) return null;
  return {
    code: s.outcome.code as BriefingBlockCode,
    ...(s.usage === undefined ? {} : { usage: s.usage }),
    ...(s.outcome.estimatedInputTokens === undefined
      ? {}
      : { estimatedInputTokens: s.outcome.estimatedInputTokens }),
    ...(s.outcome.maxInputTokens === undefined ? {} : { maxInputTokens: s.outcome.maxInputTokens }),
  };
};

const noteOfPreview = (p: BriefingPreview): BlockedNote => ({
  code: p.blocked!.code,
  usage: p.usage,
  estimatedInputTokens: p.estimatedInputTokens,
  ...(p.blocked!.maxInputTokens === undefined ? {} : { maxInputTokens: p.blocked!.maxInputTokens }),
});

export function useBriefing(scope: Scope): BriefingHook {
  const { lang } = useShell();
  const path = briefingPath(scope, lang);
  const load = useCallback(
    (signal: AbortSignal) => apiGet<BriefingState>(path, { signal }).then((a) => a.data),
    [path],
  );
  const resource = useResource(`briefing:${path}`, load, {
    failureLog: 'org' in scope ? undefined : 'u11-briefing-failed',
  });
  const [shown, setShown] = useState<Shown | null>(null);
  const [postFailed, setPostFailed] = useState(false);
  const [reloaded, setReloaded] = useState(false);
  const [note, setNote] = useState<Held<BlockedNote> | null>(null);
  const [preview, setPreview] = useState<OpenPreview | null>(null);
  const [sent, setSent] = useState(0);
  /** Review R-01: the generation of the last preview request (cancel() moves it on). */
  const asked = useRef(0);
  const base = resource.value;
  const answered = shown !== null && shown.path === path && shown.base === base;
  const raw = answered ? shown.value : base;
  // A blocked POST answer is shown as the warning over the state it was asked from.
  const current = raw !== null && raw.state === 'blocked' ? (answered ? base : raw) : raw;
  const generating = current?.state === 'generating';
  const held = note !== null && note.path === path && note.base === base ? note.value : null;
  const blocked =
    held !== null && current?.state !== 'done' && current?.state !== 'generating' ? held : null;
  const open = preview !== null && preview.path === path ? preview : null;

  useEffect(() => {
    if (!generating) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      apiGet<BriefingState>(path, { signal: controller.signal }).then(
        (answer) => setShown({ path, base, value: answer.data }),
        () => undefined,
      );
    }, POLL_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [generating, current, path, base]);

  const { reload } = resource;
  const bodyOf = useCallback(
    (packHash: string, regenerate: boolean) => ({
      ...('org' in scope
        ? { scope: 'org' }
        : 'spaceKey' in scope
          ? { spaceKey: scope.spaceKey }
          : { intentKey: scope.intentKey }),
      lang,
      packHash,
      ...(regenerate ? { regenerate: true } : {}),
    }),
    [scope, lang],
  );

  const post = useCallback(
    (packHash: string, regenerate: boolean, retried: boolean, again: () => void) => {
      setPostFailed(false);
      setReloaded(false);
      apiSend<BriefingState>('POST', '/briefings', bodyOf(packHash, regenerate)).then(
        (answer) => {
          setPreview(null);
          if (answer === null) return;
          const blockedNote = noteOfState(answer.data);
          if (blockedNote !== null) setNote({ path, base, value: blockedNote });
          else setSent((n) => n + 1);
          setShown({ path, base, value: answer.data });
        },
        (err: unknown) => {
          const reason = reasonOf(err);
          if (reason === 'pack-changed' && !retried) {
            again();
            return;
          }
          setPreview(null);
          if (reason === 'pack-changed') setReloaded(true);
          if (reason === 'pack-changed' || reason === 'regenerate-not-needed') reload();
          else setPostFailed(true);
        },
      );
    },
    [bodyOf, path, base, reload],
  );

  const ask = useCallback(
    (regenerate: boolean, retried: boolean) => {
      const at = { path, base, regenerate, retried };
      // Review R-01: an answer that arrives after [취소] / Esc (a newer generation) is dropped.
      const generation = ++asked.current;
      const isLatest = () => asked.current === generation;
      setNote(null);
      setPreview({ ...at, value: { kind: 'loading' } });
      apiGet<BriefingPreview>(previewPath(scope, lang)).then(
        ({ data }) => {
          if (!isLatest()) return;
          if (data.running === true || data.blocked !== undefined) {
            setPreview(null);
            if (data.blocked !== undefined) setNote({ path, base, value: noteOfPreview(data) });
            if (data.running === true || data.blocked?.code === 'disabled') reload();
            return;
          }
          setPreview({ ...at, value: { kind: 'shown', data } });
        },
        () => {
          if (isLatest()) setPreview({ ...at, value: { kind: 'failed' } });
        },
      );
    },
    [scope, lang, path, base, reload],
  );

  const create = useCallback(
    (regenerate: boolean) => {
      if (current === null) return;
      if (current.sample) {
        post(current.packHash, regenerate, true, () => undefined);
        return;
      }
      ask(regenerate, false);
    },
    [current, post, ask],
  );

  const send = useCallback(() => {
    if (open === null || open.value.kind !== 'shown') return;
    const { regenerate, retried } = open;
    post(open.value.data.packHash, regenerate, retried, () => ask(regenerate, true));
  }, [open, post, ask]);

  const cancel = useCallback(() => {
    asked.current += 1;
    setPreview(null);
  }, []);

  return {
    state: current,
    failed: resource.failed,
    postFailed,
    reloaded,
    blocked,
    preview: open === null ? null : open.value,
    sent,
    create,
    send,
    cancel,
    reload,
  };
}
