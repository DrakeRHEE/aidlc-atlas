// Outputs (BR31.1, US3.2, NFR10.6): the three numbers (units, code changes, documents - 'no
// data' when the records do not tell), then the documents per stage and unit with '승인 대기'
// next to a stage awaiting approval, each with [Open]. Follows the stage selection.
import Box from '@cloudscape-design/components/box';
import Button, { type ButtonProps } from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import Header from '@cloudscape-design/components/header';
import KeyValuePairs from '@cloudscape-design/components/key-value-pairs';
import SpaceBetween from '@cloudscape-design/components/space-between';
import StatusIndicator from '@cloudscape-design/components/status-indicator';
import { useRef } from 'react';
import type { OutputDocument } from '../../../shared/contracts/index.ts';
import { LazyEmptyState } from '../../app-shell/empty-states/LazyEmptyState.tsx';
import { useT } from '../../app-shell/messages.ts';
import { inSelection, useDetail } from '../detail-context.tsx';
import { stageText } from '../format.ts';

function DocumentRow({ doc }: { doc: OutputDocument }) {
  const t = useT();
  const detail = useDetail();
  const button = useRef<ButtonProps.Ref>(null);
  return (
    <li data-testid="u4-output-doc">
      <SpaceBetween direction="horizontal" size="xs" alignItems="center">
        <span>{doc.name}</span>
        <Button
          ref={button}
          variant="inline-link"
          ariaLabel={t('u4.outputs.openLabel', { name: doc.name })}
          onClick={() => detail?.openOutput(doc.path, button.current)}
          data-testid="u4-output-open"
        >
          {t('u4.outputs.open')}
        </Button>
      </SpaceBetween>
    </li>
  );
}

export function StageOutputs() {
  const t = useT();
  const detail = useDetail();
  if (!detail) return null;
  const outputs = detail.outputs;
  const groups = (outputs?.groups ?? []).filter((g) =>
    inSelection(detail.selection, g.stage, g.unit),
  );
  const noInfo = t('u4.noInfo');
  return (
    <div data-testid="u4-outputs">
      <Container header={<Header variant="h2">{t('u4.outputs.title')}</Header>}>
        <SpaceBetween size="m">
          <div data-testid="u4-output-counts">
            <KeyValuePairs
              columns={3}
              items={[
                { label: t('u4.outputs.units'), value: outputs?.units ?? noInfo },
                {
                  label: t('u4.outputs.codeChanges'),
                  value:
                    outputs?.codeChanges === null || outputs === null
                      ? noInfo
                      : t('u4.outputs.codeChangesValue', { count: outputs.codeChanges }),
                },
                { label: t('u4.outputs.documents'), value: outputs?.documents ?? 0 },
              ]}
            />
          </div>
          {groups.every((g) => g.documents.length === 0 && g.reviews.length === 0) ? (
            // U46 (BR461.1): the empty-state kit, today's sentence as its title.
            <LazyEmptyState
              place="intent.outputs"
              fallback={t('u4.outputs.empty')}
              testId="u4-outputs-empty"
            />
          ) : (
            groups.map((g) => (
              <div
                key={`${g.stage}\n${g.unit ?? ''}`}
                data-testid="u4-output-group"
                data-stage={g.stage}
              >
                <SpaceBetween direction="horizontal" size="s" alignItems="center">
                  {/* U10 (BR83.4, axe heading-order): h3 under the h2 container title,
                      drawn at the h4 size it had. */}
                  <Box variant="h3" fontSize="heading-s">
                    {stageText(t, g.stage, g.unit)}
                  </Box>
                  {g.awaitingApproval && (
                    <span data-testid="u4-output-awaiting">
                      <StatusIndicator type="pending">{t('u4.outputs.awaiting')}</StatusIndicator>
                    </span>
                  )}
                </SpaceBetween>
                <ul className="u4-plain-list">
                  {g.documents.map((doc) => (
                    <DocumentRow key={doc.path} doc={doc} />
                  ))}
                </ul>
                {g.reviews.length > 0 && (
                  <ExpandableSection
                    headerText={`${t('u4.outputs.reviews')} (${g.reviews.length})`}
                  >
                    <ul className="u4-plain-list">
                      {g.reviews.map((doc) => (
                        <DocumentRow key={doc.path} doc={doc} />
                      ))}
                    </ul>
                  </ExpandableSection>
                )}
              </div>
            ))
          )}
        </SpaceBetween>
      </Container>
    </div>
  );
}
