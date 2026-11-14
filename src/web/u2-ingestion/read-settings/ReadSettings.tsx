// U31 read settings (BR314.3, BR315.5, frontend-components.md 1-3; the lazy `read-settings` chunk,
// NFR8.311): below the source table of the settings screen, real mode only - the large files the
// automatic read left out, each with [이 파일 읽기], and [읽기 캐시 지우기] with its one-line
// description. A request in flight sets its button loading (a second press sends nothing); the
// answer is one result line. 409 on the clear is the busy wording; any other failure goes to the
// shell's error notices. Every text is a React text child; Cloudscape parts only.
import Alert from '@cloudscape-design/components/alert';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useState } from 'react';
import type { Source } from '../../../shared/contracts/index.ts';
import { ApiClientError, apiSend } from '../../api/client.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { useReadT } from './messages.ts';

export interface ReadSettingsProps {
  readonly sources: readonly Source[];
  /** Called after an accepted request (the screen reads the sources again). */
  readonly onChanged: () => void;
}

type Result = { readonly ok: boolean; readonly key: string } | null;

const MIB = 1024 * 1024;
const enc = encodeURIComponent;

export default function ReadSettings({ sources, onChanged }: ReadSettingsProps) {
  const t = useReadT();
  const { reportError, refreshStatus } = useShell();
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<Result>(null);
  const withLarge = sources.filter((s) => (s.largeFiles?.length ?? 0) > 0);

  const send = (id: string, path: string, body: unknown, done: string): void => {
    if (busy !== null) return;
    setBusy(id);
    setResult(null);
    apiSend('POST', path, body)
      .then(
        () => {
          setResult({ ok: true, key: done });
          onChanged();
          refreshStatus();
        },
        (err: unknown) => {
          if (id === 'clear' && err instanceof ApiClientError && err.status === 409) {
            setResult({ ok: false, key: 'u2.read.cache.busy' });
          } else reportError(err);
        },
      )
      .finally(() => setBusy(null));
  };

  return (
    <div data-testid="read-settings">
      <SpaceBetween size="m">
        {withLarge.length > 0 && (
          <div data-testid="read-settings-large">
            <Header variant="h3">{t('u2.read.large.title')}</Header>
            {withLarge.map((s) => (
              <SpaceBetween key={s.sourceId} size="xs">
                <Box variant="strong">{s.location}</Box>
                <ul data-testid="read-settings-large-list">
                  {(s.largeFiles ?? []).map((f) => {
                    const id = `${s.sourceId}:${f.relPath}`;
                    return (
                      <li key={f.relPath} data-testid="read-settings-large-file">
                        <SpaceBetween size="xs" direction="horizontal" alignItems="center">
                          <span>{f.relPath}</span>
                          <Box color="text-body-secondary">
                            <span className="atlas-number">{`${(f.size / MIB).toFixed(1)} MiB`}</span>
                          </Box>
                          <Button
                            loading={busy === id}
                            data-testid="read-settings-read-file"
                            onClick={() =>
                              send(
                                id,
                                `/sources/${enc(s.sourceId)}/large-files`,
                                { relPath: f.relPath },
                                'u2.read.large.started',
                              )
                            }
                          >
                            {t('u2.read.large.read')}
                          </Button>
                        </SpaceBetween>
                      </li>
                    );
                  })}
                </ul>
              </SpaceBetween>
            ))}
          </div>
        )}
        <div data-testid="read-settings-cache">
          <Header variant="h3" description={t('u2.read.cache.description')}>
            {t('u2.read.cache.title')}
          </Header>
          <Button
            loading={busy === 'clear'}
            data-testid="read-settings-clear"
            onClick={() => send('clear', '/read-cache/clear', {}, 'u2.read.cache.cleared')}
          >
            {t('u2.read.cache.clear')}
          </Button>
        </div>
        {result !== null && (
          <div role="status" data-testid="read-settings-result">
            <Alert type={result.ok ? 'success' : 'error'}>{t(result.key)}</Alert>
          </div>
        )}
      </SpaceBetween>
    </div>
  );
}
