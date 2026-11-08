// One cell of the AI-DLC adoption table (BR126.4, BR128.1; interaction-spec PluginStatusCell):
// per harness, (1) the state line, (2) the version line when there is one, (3) the type add-on
// lines. Every line is a symbol + words badge, so no state is told by colour alone. A cell with
// no line at all draws '—' (AC5.1.7). Opening a line asks /plugin-status/cell?kind=aidlc for
// the deciding record ("which file said what") and names the unreadable file.
import Box from '@cloudscape-design/components/box';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import { useState } from 'react';
import type { PluginCell, PluginCellLine } from '../../../shared/contracts/index.ts';
import { useT } from '../../app-shell/messages.ts';
import { AdoptionBadge } from '../../app-shell/visual/index.ts';
import { fetchCell } from '../api.ts';
import {
  adoptionStateText,
  adoptionTypeTexts,
  adoptionVersionText,
  harnessLabel,
} from '../format.ts';

export interface AdoptionCellProps {
  readonly projectKey: string;
  readonly catalogId: string;
  readonly lines: readonly PluginCellLine[];
}

function Lines({ line, detail }: { line: PluginCellLine; detail: PluginCell | null }) {
  const t = useT();
  const state = adoptionStateText(t, line, detail?.reasonFile ?? null);
  const version = adoptionVersionText(t, line);
  const types = adoptionTypeTexts(t, line);
  return (
    <>
      <div data-testid="u6-adoption-state">
        <AdoptionBadge state={state.state} text={`${state.text} (${harnessLabel(t, line.h)})`} />
      </div>
      {version && (
        <div data-testid="u6-adoption-version">
          <AdoptionBadge state={version.state} text={version.text} />
        </div>
      )}
      {types.map((add) => (
        <div key={add.text} data-testid="u6-adoption-type">
          {add.state === null ? (
            <Box variant="small">{add.text}</Box>
          ) : (
            <AdoptionBadge state={add.state} text={add.text} />
          )}
        </div>
      ))}
    </>
  );
}

function OpenableLine({
  line,
  projectKey,
  catalogId,
}: { line: PluginCellLine } & Omit<AdoptionCellProps, 'lines'>) {
  const t = useT();
  const [detail, setDetail] = useState<PluginCell | null>(null);
  const open = (expanded: boolean): void => {
    if (!expanded || detail !== null) return;
    fetchCell(projectKey, catalogId, 'aidlc').then(
      (res) => setDetail(res.data.find((c) => c.harness === line.h) ?? null),
      () => undefined,
    );
  };
  const state = adoptionStateText(t, line, detail?.reasonFile ?? null);
  return (
    <ExpandableSection
      variant="footer"
      headerText={
        <AdoptionBadge state={state.state} text={`${state.text} (${harnessLabel(t, line.h)})`} />
      }
      onChange={({ detail: d }) => open(d.expanded)}
      data-testid="u6-adoption-open"
    >
      <Lines line={line} detail={detail} />
      {detail && (
        <Box variant="small" data-testid="u6-adoption-evidence">
          {t(`u6.adoption.evidence.${detail.evidence ?? 'line-unreadable'}`)}
        </Box>
      )}
      {line.d && (
        <Box variant="small" data-testid="u6-adoption-clones-differ">
          {t('u6.status.clonesDiffer')}
        </Box>
      )}
    </ExpandableSection>
  );
}

export function AdoptionCell({ projectKey, catalogId, lines }: AdoptionCellProps) {
  const t = useT();
  if (lines.length === 0) {
    return (
      <div data-testid="u6-adoption-cell">
        <Box data-testid="u6-adoption-no-cell">{t('u6.adoption.noCell')}</Box>
      </div>
    );
  }
  return (
    <div data-testid="u6-adoption-cell">
      {lines.map((line) => (
        <OpenableLine key={line.h} line={line} projectKey={projectKey} catalogId={catalogId} />
      ))}
    </div>
  );
}
