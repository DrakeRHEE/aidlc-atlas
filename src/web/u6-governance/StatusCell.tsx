// One cell of the status table (BR47.1, BR46.3, NFR7.14): one line per harness with the icon
// (decoration, aria-hidden) and the words, so the state never depends on colour. An unknown line
// opens with Enter / Space (Cloudscape ExpandableSection) and shows its reason; opening it asks
// /plugin-status/cell for the full line (reason file, matched key). The install note and
// 'differs between sources' are added as words.
import Box from '@cloudscape-design/components/box';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import { useState } from 'react';
import type { PluginCell, PluginCellLine } from '../../shared/contracts/index.ts';
import { useT, type Translate } from '../app-shell/messages.ts';
import { fetchCell } from './api.ts';
import { reasonOfCode, reasonText, STATE_ICONS, stateOfCode, stateText } from './format.ts';

export interface StatusCellProps {
  readonly projectKey: string;
  readonly catalogId: string;
  readonly lines: readonly PluginCellLine[];
}

function notes(t: Translate, line: PluginCellLine, enabled: boolean): string[] {
  const out: string[] = [];
  if (line.i === true) out.push(t('u6.status.installedHere'));
  if (line.i === false && enabled) out.push(t('u6.status.notInstalledHere'));
  if (line.d) out.push(t('u6.status.clonesDiffer'));
  return out;
}

function LineWords({ line }: { line: PluginCellLine }) {
  const t = useT();
  const state = stateOfCode(line.s);
  return (
    <>
      <span aria-hidden="true">{STATE_ICONS[state]}</span> {stateText(t, state, line.h)}
    </>
  );
}

function UnknownLine({
  line,
  projectKey,
  catalogId,
}: { line: PluginCellLine } & Omit<StatusCellProps, 'lines'>) {
  const t = useT();
  const [detail, setDetail] = useState<PluginCell | null>(null);
  const reason = reasonOfCode(line.r);
  const open = (expanded: boolean): void => {
    if (!expanded || detail !== null) return;
    fetchCell(projectKey, catalogId).then(
      (res) => setDetail(res.data.find((c) => c.harness === line.h) ?? null),
      () => undefined,
    );
  };
  return (
    <ExpandableSection
      variant="footer"
      headerText={<LineWords line={line} />}
      onChange={({ detail: d }) => open(d.expanded)}
      data-testid="u6-cell-unknown"
    >
      <Box variant="small" data-testid="u6-cell-reason">
        {reason !== null ? reasonText(t, reason, detail?.reasonFile ?? line.f ?? null) : ''}
      </Box>
      {notes(t, line, false).map((n) => (
        <Box key={n} variant="small">
          {n}
        </Box>
      ))}
    </ExpandableSection>
  );
}

export function StatusCell({ projectKey, catalogId, lines }: StatusCellProps) {
  const t = useT();
  return (
    <div data-testid="u6-cell">
      {lines.map((line) =>
        stateOfCode(line.s) === 'unknown' ? (
          <UnknownLine key={line.h} line={line} projectKey={projectKey} catalogId={catalogId} />
        ) : (
          <div key={line.h} data-testid="u6-cell-line">
            <LineWords line={line} />
            {notes(t, line, stateOfCode(line.s) === 'enabled').map((n) => (
              <Box key={n} variant="small">
                {n}
              </Box>
            ))}
          </div>
        ),
      )}
    </div>
  );
}
