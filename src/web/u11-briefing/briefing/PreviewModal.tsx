// U36 preview modal (rules.md BR364.3; interaction-spec PreviewModal; nfr-design
// reliability-design.md RD-5; logical-components.md LC-16), in the lazy `briefing` chunk. What a
// [보내기] would send, before it is sent: the lead sentence (facts, model name, pseudonyms), the
// fact count of each kind, the estimated input tokens and this period's count; the whole pack as
// indented JSON in a closed expandable section. [취소] and Esc send nothing; [보내기] is the one
// primary button. While the preview is asked the body is a spinner and [보내기] is off; a failed
// preview says so with [닫기]. Cloudscape Modal keeps the focus inside and gives it back when it
// closes. Every text - the pack included - is a React text child.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import Modal from '@cloudscape-design/components/modal';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import { modelLabel } from '../../../shared/briefing-models.ts';
import { useBriefingT } from './briefing-messages.ts';
import type { PreviewUi } from './use-briefing.ts';

const P = 'u11.briefing.preview.';

export interface PreviewModalProps {
  readonly preview: PreviewUi | null;
  readonly scopeLabel: string;
  onSend(): void;
  onDismiss(): void;
}

function Shown({ preview }: { preview: Extract<PreviewUi, { kind: 'shown' }> }) {
  const t = useBriefingT();
  const { data } = preview;
  const facts = data.factCounts.reduce((n, row) => n + row.count, 0);
  return (
    <SpaceBetween size="m">
      <Box data-testid="briefing-preview-lead">
        {t(`${P}lead`, { n: facts, model: modelLabel(data.model), k: data.pseudonymCount })}
      </Box>
      <table data-testid="briefing-preview-counts">
        <thead>
          <tr>
            <th scope="col">{t(`${P}kind`)}</th>
            <th scope="col">{t(`${P}count`)}</th>
          </tr>
        </thead>
        <tbody>
          {data.factCounts.map((row) => (
            <tr key={row.kind}>
              <th scope="row">{t(`u11.briefing.kind.${row.kind}`)}</th>
              <td>{row.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Box data-testid="briefing-preview-tokens">
        {t(`${P}tokens`, { n: data.estimatedInputTokens })}
      </Box>
      <Box data-testid="briefing-preview-usage">
        {t(`${P}usage`, {
          used: data.usage.used,
          limit: data.usage.limit,
          days: data.usage.periodDays,
        })}
      </Box>
      <ExpandableSection headerText={t(`${P}json`)} data-testid="briefing-preview-json">
        {/* Review R-06: no inline size value - the modal body's own scroll holds a long pack. */}
        <Box variant="pre" data-testid="briefing-preview-pack">
          {JSON.stringify(data.pack ?? null, null, 2)}
        </Box>
      </ExpandableSection>
    </SpaceBetween>
  );
}

export function PreviewModal({ preview, scopeLabel, onSend, onDismiss }: PreviewModalProps) {
  const t = useBriefingT();
  const failed = preview?.kind === 'failed';
  const footer = (
    <Box float="right">
      <SpaceBetween direction="horizontal" size="xs">
        <Button variant="link" onClick={onDismiss} data-testid="briefing-preview-cancel">
          {t(failed ? `${P}close` : `${P}cancel`)}
        </Button>
        {!failed && (
          <Button
            variant="primary"
            onClick={onSend}
            disabled={preview?.kind !== 'shown'}
            data-testid="briefing-preview-send"
          >
            {t(`${P}send`)}
          </Button>
        )}
      </SpaceBetween>
    </Box>
  );
  return (
    <Modal
      visible={preview !== null}
      size="large"
      onDismiss={onDismiss}
      header={t(`${P}title`, { scope: scopeLabel })}
      footer={footer}
      data-testid="briefing-preview"
    >
      {preview?.kind === 'shown' && <Shown preview={preview} />}
      {preview?.kind === 'loading' && (
        <div data-testid="briefing-preview-loading">
          <StatusIndicator type="loading">{t(`${P}loading`)}</StatusIndicator>
        </div>
      )}
      {failed && <Box data-testid="briefing-preview-failed">{t(`${P}failed`)}</Box>}
    </Modal>
  );
}
