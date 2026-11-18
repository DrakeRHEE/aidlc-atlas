// The four C13 slots U6 fills (BR51.1, BR50.2, C19-1, C19-4; AC2.4.1's plugin part, AC4.3.2):
//   project.summary.pluginsEnabled - '플러그인 켜짐 n/m' (to the status tab of that project),
//     '카탈로그 없음' with [카탈로그로], or '플러그인 확인 불가 (이유)' - never '0/0';
//   project.summary.versions - '2.11.2 (Claude Code)' badges with '최신보다 낮음 (최신 x)';
//   intent.detail.version - '버전 2.11.2 (추정)' or '2.10.4 → 2.11.2 (추정)', basis to open;
//   intent.detail.documents - documents linked to the intent / for the whole space.
// Each slot loads on its own after the screen is drawn (NFR1.56); a failure shows
// '불러오지 못함' in that slot only.
// U18 (BR118.3): the two project-summary card shapes (plugins enabled, versions) render
// through the shared MetricCard frame instead of a hand-drawn key-label pair; the wording,
// values, links and test ids are unchanged (the plugin cell wording is U16's).
// U42 (BR422.3, SG-22): the version badge is the tinted name-tag badge - nobody has to act on
// it. The colour meaning stays: the blue badge takes the status-info tint and the
// severity-medium one the status-medium tint. The visual kit has no 'info' / 'warning' meaning,
// so the two existing meanings with exactly those Cloudscape colours are used (trace.in-progress
// = colorChartsStatusInfo, trace.unknown = colorChartsStatusMedium); both are in the U38
// contrast test. The words are unchanged.
import Box from '@cloudscape-design/components/box';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback } from 'react';
import type { ReferenceDocument } from '../../../shared/contracts/index.ts';
import { useT } from '../../app-shell/messages.ts';
import type { SlotProps } from '../../app-shell/registry.ts';
import { followHandler } from '../../app-shell/router.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { MetricCard, TintedBadge, type SemanticMeaning } from '../../app-shell/visual/index.ts';
import { fetchDocuments, fetchIntentVersion, fetchProjectVersions, fetchStatus } from '../api.ts';
import {
  adoptionSummaryText,
  harnessLabel,
  intentVersionText,
  localTime,
  versionText,
} from '../format.ts';
import { pluginsHref } from '../paths.ts';
import { useGovernanceLoad } from './use-load.ts';

/** BR422.3: the info tint (the old blue badge) and the warning tint (old severity-medium). */
const VERSION_INFO: SemanticMeaning = 'trace.in-progress';
const VERSION_WARNING: SemanticMeaning = 'trace.unknown';

function Failed() {
  const t = useT();
  return (
    <Box color="text-status-error" data-testid="u6-slot-failed">
      {t('u6.slot.failed')}
    </Box>
  );
}

function Pending() {
  const t = useT();
  return <Box data-testid="u6-slot-pending">{t('u6.pending')}</Box>;
}

/**
 * U16 (FR9, BR127.2): the project's AI-DLC plugin cell. It asks the same status path with
 * kind=aidlc and writes '적용 n개 · <이름> <버전>, …' with '버전 다름(저작 x.y.z)' per plugin,
 * then '꺼짐 n개'; an unjudgeable project shows '확인 불가' only. The empty state (no plugin
 * folder and no compose stamp anywhere) keeps the way to the plugin screen.
 */
export function ProjectPlugins({ context }: SlotProps) {
  const t = useT();
  const projectKey = context.projectKey ?? '';
  const load = useCallback(
    () => fetchStatus({ kind: 'aidlc', projectKey }).then((r) => r.data),
    [projectKey],
  );
  const { value, failed } = useGovernanceLoad(projectKey ? `u6:plugins:${projectKey}` : null, load);
  const row = value?.rows[0];
  let body;
  if (failed) body = <Failed />;
  else if (value === null) body = <Pending />;
  else if (value.entries.length === 0) {
    body = (
      <SpaceBetween direction="horizontal" size="xs">
        <span data-testid="u6-slot-plugins-value">{t('u6.adoption.empty')}</span>
        <Link href={pluginsHref()} onFollow={followHandler(pluginsHref())}>
          {t('u6.slot.toPlugins')}
        </Link>
      </SpaceBetween>
    );
  } else if (!row) body = <Failed />;
  else {
    const href = pluginsHref({ tab: 'status', projectKey });
    body = (
      <Link href={href} onFollow={followHandler(href)} data-testid="u6-slot-plugins-value">
        {adoptionSummaryText(t, row.adoption)}
      </Link>
    );
  }
  return (
    <div data-testid="u6-slot-plugins">
      <MetricCard label={t('u6.slot.plugins')} value={body} />
    </div>
  );
}

export function ProjectVersions({ context }: SlotProps) {
  const t = useT();
  const projectKey = context.projectKey ?? '';
  const load = useCallback(
    () => fetchProjectVersions(projectKey).then((r) => r.data),
    [projectKey],
  );
  const { value, failed } = useGovernanceLoad(
    projectKey ? `u6:versions:${projectKey}` : null,
    load,
  );
  const body = failed ? (
    <Failed />
  ) : value === null ? (
    <Pending />
  ) : value.length === 0 ? (
    <span data-testid="u6-slot-version-badge">{t('u6.version.none')}</span>
  ) : (
    <SpaceBetween direction="horizontal" size="xs">
      {value.map((v) => (
        <span key={v.harness} data-testid="u6-slot-version-badge">
          <TintedBadge
            meaning={v.isOlder ? VERSION_WARNING : VERSION_INFO}
            testId="u6-slot-version-tint"
            text={t('u6.version.badge', {
              version: versionText(t, v.frameworkVersion, v.stampUnreadable),
              harness: harnessLabel(t, v.harness),
            })}
          />
          {v.isOlder && v.newestVersion && (
            <Box variant="small" display="inline" data-testid="u6-slot-version-older">
              {' '}
              {t('u6.version.older', { newest: v.newestVersion })}
            </Box>
          )}
          {v.clonesDiffer && (
            <Box variant="small" display="inline">
              {' '}
              {t('u6.status.clonesDiffer')}
            </Box>
          )}
        </span>
      ))}
    </SpaceBetween>
  );
  return (
    <div data-testid="u6-slot-versions">
      <MetricCard label={t('u6.slot.versions')} value={body} />
    </div>
  );
}

export function IntentVersion({ context }: SlotProps) {
  const t = useT();
  const intentKey = context.intentKey ?? '';
  const load = useCallback(() => fetchIntentVersion(intentKey).then((r) => r.data), [intentKey]);
  const { value, failed } = useGovernanceLoad(
    intentKey ? `u6:intent-version:${intentKey}` : null,
    load,
  );
  return (
    <div data-testid="u6-slot-intent-version">
      {failed ? (
        <Failed />
      ) : value === null ? (
        <Pending />
      ) : (
        <SpaceBetween size="xxs">
          {value.map((e) => (
            <div key={e.harness}>
              {/* U40 (BR402.5, SG-6): secondary-colour body text, not bold. */}
              <Box color="text-body-secondary" data-testid="u6-slot-intent-version-value">
                {intentVersionText(t, e)}
                {value.length > 1 || e.harness !== 'claude'
                  ? ` · ${harnessLabel(t, e.harness)}`
                  : ''}
              </Box>
              <ExpandableSection variant="footer" headerText={t('u6.version.basisTitle')}>
                <Box variant="small" data-testid="u6-slot-intent-version-basis">
                  {t(`u6.version.basis.${e.basis}`)}
                </Box>
              </ExpandableSection>
            </div>
          ))}
        </SpaceBetween>
      )}
    </div>
  );
}

function DocList({ docs, testId }: { docs: readonly ReferenceDocument[]; testId: string }) {
  const { lang } = useShell();
  return (
    <ul data-testid={testId}>
      {docs.map((d) => (
        <li key={d.documentId}>
          <span data-testid="u6-slot-doc-title">{d.title}</span>
          {d.kind ? ` · ${d.kind}` : ''}
          {d.lastSyncedAt ? ` · ${localTime(d.lastSyncedAt, lang) ?? ''}` : ''}
        </li>
      ))}
    </ul>
  );
}

export function IntentDocuments({ context }: SlotProps) {
  const t = useT();
  const intentKey = context.intentKey ?? '';
  const load = useCallback(() => fetchDocuments({ intentKey }).then((r) => r.data), [intentKey]);
  const { value, failed } = useGovernanceLoad(
    intentKey ? `u6:intent-docs:${intentKey}` : null,
    load,
  );
  let body;
  if (failed) body = <Failed />;
  else if (value === null) body = <Pending />;
  else {
    const linked = value.filter(
      (d) => d.scope === 'intents' && d.linkedIntents.some((l) => l.intentKey === intentKey),
    );
    const space = value.filter((d) => d.scope === 'space');
    body =
      linked.length === 0 && space.length === 0 ? (
        <Box data-testid="u6-slot-no-docs">{t('u6.slot.noDocs')}</Box>
      ) : (
        <SpaceBetween size="s">
          <div>
            <Box variant="h4">{t('u6.slot.linkedDocs')}</Box>
            {linked.length === 0 ? (
              <Box data-testid="u6-slot-no-linked">{t('u6.slot.noLinked')}</Box>
            ) : (
              <DocList docs={linked} testId="u6-slot-linked-docs" />
            )}
          </div>
          <div>
            <Box variant="h4">{t('u6.slot.spaceDocs')}</Box>
            <DocList docs={space} testId="u6-slot-space-docs" />
          </div>
        </SpaceBetween>
      );
  }
  return (
    <div data-testid="u6-slot-documents">
      <Box variant="h3">{t('u6.slot.documents')}</Box>
      {body}
    </div>
  );
}
