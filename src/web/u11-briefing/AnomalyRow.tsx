// U32 one anomaly line (BR326.3, AC1.1.3, AC1.1.4, AC1.4.6; security-design.md SC-8): the
// severity badge (its words with a fixed meaning colour - high bad, medium warning, low
// information - so the colour never carries the meaning alone), the kind, the target label, the
// evidence numbers and the detail link. A severity or kind the screen does not know is drawn
// neutral with its raw text. Record texts are React text children only; the link is drawn only
// for an in-app path (isAppPath) and never leaves the app. There is no decision button.
// Cloudscape parts only - no CSS of its own (the U37 static style test).
import Badge, { type BadgeProps } from '@cloudscape-design/components/badge';
import Box from '@cloudscape-design/components/box';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import type { Anomaly, AnomalyEvidence } from '../../shared/contracts/index.ts';
import { followHandler } from '../app-shell/router.ts';
import type { Translate } from '../app-shell/messages.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { formatDateTime, TintedBadge } from '../app-shell/visual/index.ts';
import { isAppPath } from './app-path.ts';
import { hasPartMessage, usePartT } from './part-messages.ts';

const BADGE_COLORS: Readonly<Record<string, BadgeProps['color']>> = {
  high: 'severity-high',
  medium: 'severity-medium',
  low: 'blue',
};

const P = 'u11.anomalies.';

/** The wording of a key, or the raw text when the screen has no wording for it. */
const wordingOr = (t: Translate, key: string, raw: string): string =>
  hasPartMessage(`${P}${key}`) ? t(`${P}${key}`) : raw;

/** One evidence number with its unit: cents as money, the rest with the unit wording. */
export function evidenceText(t: Translate, e: AnomalyEvidence): string {
  const number =
    e.unit === 'cents'
      ? `$${(e.value / 100).toFixed(2)}`
      : hasPartMessage(`${P}unit.${e.unit}`)
        ? t(`${P}unit.${e.unit}`, { value: e.value })
        : String(e.value);
  return hasPartMessage(`${P}evidence.${e.name}`)
    ? t(`${P}evidence.${e.name}`, { value: number })
    : `${e.name} ${number}`;
}

export function AnomalyRow({ anomaly }: { anomaly: Anomaly }) {
  const t = usePartT();
  const { lang } = useShell();
  const color = BADGE_COLORS[anomaly.severity] ?? 'grey';
  const known = BADGE_COLORS[anomaly.severity] !== undefined;
  const kind = wordingOr(t, `kind.${anomaly.kind}`, anomaly.kind);
  return (
    <div data-testid="anomaly-row" data-kind={anomaly.kind} data-severity={anomaly.severity}>
      <SpaceBetween direction="horizontal" size="xs" alignItems="center">
        <span data-testid="anomaly-severity" data-known={known ? 'true' : 'false'}>
          <Badge color={color}>
            {wordingOr(t, `severity.${anomaly.severity}`, anomaly.severity)}
          </Badge>
        </span>
        <Box variant="strong" data-testid="anomaly-kind">
          {kind}
        </Box>
        <span data-testid="anomaly-target">{anomaly.target.label}</span>
        {/* U31 (BR317.3): from a stale source - the words and the time, never colour alone. */}
        {anomaly.stale && (
          <span data-testid="anomaly-stale">
            <TintedBadge text={t(`${P}stale`)} testId="anomaly-stale-badge" />{' '}
            {anomaly.staleAsOf !== undefined &&
              t(`${P}stale.asOf`, {
                time: formatDateTime(
                  anomaly.staleAsOf,
                  lang,
                  Intl.DateTimeFormat().resolvedOptions().timeZone,
                ),
              })}
          </span>
        )}
        {anomaly.evidence.map((e) => (
          <Box key={e.name} color="text-body-secondary" data-testid="anomaly-evidence">
            <span className="atlas-number">{evidenceText(t, e)}</span>
          </Box>
        ))}
        {isAppPath(anomaly.detailPath) ? (
          <Link
            href={anomaly.detailPath}
            onFollow={followHandler(anomaly.detailPath)}
            // Each link names its own row, so equal link words never point two ways.
            ariaLabel={`${t(`${P}detail.link`)}: ${kind} - ${anomaly.target.label}`}
            data-testid="anomaly-link"
          >
            {t(`${P}detail.link`)}
          </Link>
        ) : null}
      </SpaceBetween>
    </div>
  );
}
