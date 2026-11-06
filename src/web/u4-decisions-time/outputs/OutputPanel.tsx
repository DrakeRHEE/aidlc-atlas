// The [Open] panel (BR31.2, NFR1.40, NFR7.10): the output's path with a copy button and its
// text - .md files up to 256 KB rendered by the markdown viewer (dynamic import), anything
// larger or not .md as plain text with line breaks kept. Esc or the close button closes it;
// the page then returns the focus to the [Open] button.
import Alert from '@cloudscape-design/components/alert';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Spinner from '@cloudscape-design/components/spinner';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { MARKDOWN_RENDER_LIMIT } from '../../../shared/contracts/index.ts';
import { useT } from '../../app-shell/messages.ts';
import { useRequest } from '../../u3-hierarchy-people/use-request.ts';
import { fetchOutputContent } from '../api.ts';
import type { DetailTab } from '../detail-query.ts';
import { intentDetailHref } from '../paths.ts';

const SafeMarkdown = lazy(() => import('../markdown/SafeMarkdown.tsx'));

export interface OutputPanelProps {
  readonly intentKey: string;
  readonly path: string;
  readonly outputPaths: readonly string[];
  /** U11 (BR84.1): links between outputs keep the open tab. */
  readonly tab?: DetailTab | null;
  onClose(): void;
}

export function OutputPanel(props: OutputPanelProps) {
  const t = useT();
  const { intentKey, path, onClose } = props;
  const tab = props.tab ?? null;
  const load = useCallback(() => fetchOutputContent(intentKey, path), [intentKey, path]);
  const request = useRequest(`content:${intentKey}:${path}`, load);
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLDivElement>(null);
  const name = path.split('/').pop() ?? path;
  const outputHref = useCallback(
    (p: string) => intentDetailHref(intentKey, { tab, output: p }),
    [intentKey, tab],
  );

  useEffect(() => {
    closeRef.current?.querySelector('button')?.focus();
  }, [path]);

  const content = request.value?.data ?? null;
  const isMarkdown = name.toLowerCase().endsWith('.md');
  const rendered = content !== null && isMarkdown && content.size <= MARKDOWN_RENDER_LIMIT;
  return (
    <div
      role="dialog"
      aria-label={name}
      data-testid="u4-output-panel"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <Container
        header={
          <Header
            variant="h2"
            actions={
              <div ref={closeRef}>
                <Button
                  variant="icon"
                  iconName="close"
                  ariaLabel={t('u4.panel.close')}
                  onClick={onClose}
                  data-testid="u4-output-panel-close"
                />
              </div>
            }
            description={
              <SpaceBetween direction="horizontal" size="xs" alignItems="center">
                <Box variant="code" data-testid="u4-output-panel-path">
                  {path}
                </Box>
                <Button
                  variant="inline-link"
                  iconName="copy"
                  onClick={() => {
                    void navigator.clipboard?.writeText(path).then(() => setCopied(true));
                  }}
                  data-testid="u4-output-panel-copy"
                >
                  {copied ? t('u4.panel.copied') : t('u4.panel.copy')}
                </Button>
              </SpaceBetween>
            }
          >
            {name}
          </Header>
        }
      >
        {request.notFound || (!request.loading && content === null) ? (
          <Alert type="error" data-testid="u4-output-panel-failed">
            {t('u4.panel.failed')}
          </Alert>
        ) : content === null ? (
          <Spinner />
        ) : (
          <SpaceBetween size="s">
            {content.truncated && <Alert type="info">{t('u4.panel.truncated')}</Alert>}
            {isMarkdown && !rendered && (
              <Alert type="info" data-testid="u4-output-panel-large">
                {t('u4.panel.large')}
              </Alert>
            )}
            {rendered ? (
              <Suspense fallback={<Spinner />}>
                <SafeMarkdown
                  text={content.text}
                  currentPath={path}
                  outputPaths={props.outputPaths}
                  outputHref={outputHref}
                />
              </Suspense>
            ) : (
              <pre className="u4-raw-text" data-testid="u4-output-panel-raw">
                {content.text}
              </pre>
            )}
          </SpaceBetween>
        )}
      </Container>
    </div>
  );
}
