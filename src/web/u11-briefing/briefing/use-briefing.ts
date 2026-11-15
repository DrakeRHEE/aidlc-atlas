// U33 briefing state hook (C50, C52; frontend-components.md section 2; reliability-design.md
// section 1; NFR6.331):
//   - GET through the U30 useResource (key `briefing:` + scope + lang); a new snapshot asks again;
//   - while the state is generating, one more GET every second (a timer per answer, cleared when
//     the state changes or the place goes away); nothing is asked while ready, done, failed or off;
//   - create() POSTs the current pack hash; its answer (202 generating or 200 done) shows at once;
//     409 pack-changed asks the state again and shows the "reloaded" line, 409
//     regenerate-not-needed asks again only; any other failure stays inside the place;
//   - a failure logs only `u11-briefing-failed` and the error name (the useResource rule).
import { useCallback, useEffect, useState } from 'react';
import type { BriefingLang, BriefingState } from '../../../shared/contracts/index.ts';
import { ApiClientError, apiGet, apiSend } from '../../api/client.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { useResource } from '../../app-shell/use-resource.ts';
import type { BriefingPartProps } from '../boundary.tsx';

/** frontend-components.md section 2: the polling interval while generating. */
export const POLL_MS = 1_000;

type Scope = NonNullable<BriefingPartProps['scope']>;

/** The C50 path of a scope and language. */
export function briefingPath(scope: Scope, lang: BriefingLang): string {
  const key =
    'spaceKey' in scope
      ? `spaceKey=${encodeURIComponent(scope.spaceKey)}`
      : `intentKey=${encodeURIComponent(scope.intentKey)}`;
  return `/briefings?${key}&lang=${lang}`;
}

export interface BriefingHook {
  /** The latest known state, null while the first answer is on its way. */
  readonly state: BriefingState | null;
  /** The state request failed (the place shows the anomaly list and a retry line). */
  readonly failed: boolean;
  /** A POST failed for another reason than 409. */
  readonly postFailed: boolean;
  /** The data changed under a POST and the state was asked again. */
  readonly reloaded: boolean;
  create(regenerate: boolean): void;
  reload(): void;
}

interface Shown {
  readonly path: string;
  /** The useResource answer this one was laid over (a new answer replaces it). */
  readonly base: BriefingState | null;
  readonly value: BriefingState;
}

const reasonOf = (err: unknown): unknown =>
  err instanceof ApiClientError && err.status === 409 ? err.details.reason : null;

export function useBriefing(scope: Scope): BriefingHook {
  const { lang } = useShell();
  const path = briefingPath(scope, lang);
  const load = useCallback(
    (signal: AbortSignal) => apiGet<BriefingState>(path, { signal }).then((a) => a.data),
    [path],
  );
  const resource = useResource(`briefing:${path}`, load, { failureLog: 'u11-briefing-failed' });
  const [shown, setShown] = useState<Shown | null>(null);
  const [postFailed, setPostFailed] = useState(false);
  const [reloaded, setReloaded] = useState(false);
  const current =
    shown !== null && shown.path === path && shown.base === resource.value
      ? shown.value
      : resource.value;
  const generating = current?.state === 'generating';
  const base = resource.value;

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
  const create = useCallback(
    (regenerate: boolean) => {
      if (current === null) return;
      const body = {
        ...('spaceKey' in scope ? { spaceKey: scope.spaceKey } : { intentKey: scope.intentKey }),
        lang,
        packHash: current.packHash,
        ...(regenerate ? { regenerate: true } : {}),
      };
      setPostFailed(false);
      setReloaded(false);
      apiSend<BriefingState>('POST', '/briefings', body).then(
        (answer) => {
          if (answer !== null) setShown({ path, base, value: answer.data });
        },
        (err: unknown) => {
          const reason = reasonOf(err);
          if (reason === 'pack-changed') setReloaded(true);
          if (reason === 'pack-changed' || reason === 'regenerate-not-needed') reload();
          else setPostFailed(true);
        },
      );
    },
    [current, scope, lang, path, base, reload],
  );

  return { state: current, failed: resource.failed, postFailed, reloaded, create, reload };
}
