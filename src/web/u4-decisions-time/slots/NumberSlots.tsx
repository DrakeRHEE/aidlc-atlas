// The C13 number slots U4 fills (BR33.5): dashboard elapsed and decisions (people and AI
// counted apart, BR33.2) and the five recent decisions (BR33.4), the project's elapsed time,
// the team intent list's elapsed and participants columns (one /totals?perIntent request per
// team, BR33.1), and "의사결정에서 찾기" below the top-bar search (AC2.7.2). The numbers come
// from the server's C12 computation (/decisions/totals). A slot that fails shows only
// '불러오지 못함' in its own place.
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import Link from '@cloudscape-design/components/link';
import { useCallback } from 'react';
import type { IntentTotals, Totals } from '../../../shared/contracts/index.ts';
import { useT } from '../../app-shell/messages.ts';
import type { SlotComponent, SlotProps } from '../../app-shell/registry.ts';
import { followHandler } from '../../app-shell/router.ts';
import { fetchIntentTotals, fetchRecent, fetchTotals } from '../api.ts';
import { decisionName, elapsedText, localDateTime, personWithBasis, stageText } from '../format.ts';
import { decisionsHref, intentDetailHref } from '../paths.ts';
import { useSlotLoad } from './use-load.ts';

function Failed() {
  const t = useT();
  return <Box color="text-status-error">{t('u4.slotFailed')}</Box>;
}

function useTotals(scope: Record<string, string>, key: string) {
  const load = useCallback(() => fetchTotals(scope).then((r) => r.data), [scope]);
  return useSlotLoad<Totals>(key, load);
}

const ALL_SCOPE = {};

export function DashboardElapsed() {
  const t = useT();
  const { value, failed } = useTotals(ALL_SCOPE, 'totals:all');
  return (
    <div data-testid="u4-slot-elapsed">
      <Box variant="awsui-key-label">{t('u4.slot.elapsed')}</Box>
      {failed ? (
        <Failed />
      ) : (
        <Box variant="awsui-value-large">
          {value ? elapsedText(t, value.elapsedHours, value.waitHours) : t('u4.loading')}
        </Box>
      )}
    </div>
  );
}

export function DashboardDecisions() {
  const t = useT();
  const { value, failed } = useTotals(ALL_SCOPE, 'totals:all');
  return (
    <div data-testid="u4-slot-decisions">
      <Box variant="awsui-key-label">{t('u4.slot.decisions')}</Box>
      {failed ? (
        <Failed />
      ) : (
        <Box variant="awsui-value-large" data-testid="u4-slot-decisions-value">
          {value
            ? t('u4.slot.decisionsValue', { human: value.humanDecisions, ai: value.aiReviews })
            : t('u4.loading')}
        </Box>
      )}
    </div>
  );
}

export function RecentDecisions() {
  const t = useT();
  const load = useCallback(() => fetchRecent(5).then((r) => r.data), []);
  const { value, failed } = useSlotLoad('recent:5', load);
  return (
    <div data-testid="u4-slot-recent">
      <Container header={<Header variant="h2">{t('u4.slot.recent')}</Header>}>
        {failed ? (
          <Failed />
        ) : value === null ? (
          <Box>{t('u4.loading')}</Box>
        ) : value.length === 0 ? (
          <Box>{t('u4.slot.recentEmpty')}</Box>
        ) : (
          <ul className="u4-plain-list">
            {value.map((h) => {
              const href = intentDetailHref(h.intentKey, { event: h.eventId });
              return (
                <li key={h.eventId} data-testid="u4-slot-recent-item">
                  {localDateTime(h.occurredAt)} · {personWithBasis(t, h)} ·{' '}
                  <Link href={href} onFollow={followHandler(href)}>
                    {`${h.letter ?? ''} ${decisionName(t, h)}`}
                  </Link>{' '}
                  · {stageText(t, h.stage, h.unit)} · {h.context.intentLabel}
                </li>
              );
            })}
          </ul>
        )}
      </Container>
    </div>
  );
}

export function ProjectElapsed({ context }: SlotProps) {
  const t = useT();
  const projectKey = context.projectKey ?? '';
  const { value, failed } = useTotals(
    // A new object per key keeps the request stable for one project.
    useScope('projectKey', projectKey),
    `totals:project:${projectKey}`,
  );
  return (
    <div data-testid="u4-slot-project-elapsed">
      <Box variant="awsui-key-label">{t('u4.slot.projectElapsed')}</Box>
      {failed ? (
        <Failed />
      ) : (
        <Box>{value ? elapsedText(t, value.elapsedHours, value.waitHours) : t('u4.loading')}</Box>
      )}
    </div>
  );
}

const scopes = new Map<string, Record<string, string>>();
function useScope(name: string, value: string): Record<string, string> {
  const key = `${name}=${value}`;
  let scope = scopes.get(key);
  if (!scope) {
    scope = { [name]: value };
    scopes.set(key, scope);
  }
  return scope;
}

function useIntentRow(context: Readonly<Record<string, string>>): {
  row: IntentTotals | null;
  failed: boolean;
} {
  const spaceKey = context.spaceKey ?? '';
  const load = useCallback(() => fetchIntentTotals(spaceKey).then((r) => r.data), [spaceKey]);
  const { value, failed } = useSlotLoad(spaceKey ? `totals:space:${spaceKey}` : null, load);
  return { row: value?.find((r) => r.intentKey === context.intentKey) ?? null, failed };
}

export const IntentElapsedCell: SlotComponent = Object.assign(
  function IntentElapsedCell({ context }: SlotProps) {
    const t = useT();
    const { row, failed } = useIntentRow(context);
    if (failed) return <Failed />;
    return (
      <span data-testid="u4-slot-intent-elapsed">
        {row ? elapsedText(t, row.elapsedHours, row.waitHours) : ''}
      </span>
    );
  },
  { headerKey: 'u4.slot.elapsed' },
);

export const IntentParticipantsCell: SlotComponent = Object.assign(
  function IntentParticipantsCell({ context }: SlotProps) {
    const t = useT();
    const { row, failed } = useIntentRow(context);
    if (failed) return <Failed />;
    if (!row) return null;
    return (
      <span data-testid="u4-slot-participants">
        {row.unresolvedParticipants > 0
          ? t('u4.slot.participantsUnresolved', {
              count: row.participants,
              unresolved: row.unresolvedParticipants,
            })
          : t('u4.slot.participantsValue', { count: row.participants })}
      </span>
    );
  },
  { headerKey: 'u4.slot.participants' },
);

export function SearchFooter({ context }: SlotProps) {
  const t = useT();
  const q = (context.q ?? '').trim();
  if (q === '') return null;
  const href = decisionsHref({ q });
  return (
    <Link href={href} onFollow={followHandler(href)} data-testid="u4-search-footer">
      {t('u4.search.footer')}
    </Link>
  );
}
