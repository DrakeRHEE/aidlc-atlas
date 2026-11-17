// U43 GlossaryPopover (C61; rules.md BR437.1, BR437.2; performance-design.md PD-2, PD-4;
// security-design.md SD-5; reliability-design.md RD-3): a small info-icon button right after a
// metric name that opens its one-line explanation. The button, its name and the three state
// words are in the first-screen bundle; the explanation text comes from the lazy `glossary`
// chunk (glossary-text.tsx) the first time any button opens. One module-level promise remembers
// that load, so a second opening - of this button or another - draws the text at once without
// "불러오는 중"; a failed load forgets it, so [다시 시도] loads again. Cloudscape Popover keeps
// the focus rules (Enter / Space open, Esc closes, the focus goes back to the button; the U25
// DeltaChip way). Text is React text only.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Popover from '@cloudscape-design/components/popover';
import { useEffect, useState } from 'react';
import type { TermId } from '../../../shared/glossary/glossary.ts';
import { useT } from '../messages.ts';
import { useShell } from '../shell-context.tsx';

type GlossaryTextModule = typeof import('./glossary-text.tsx');

/** The lazy load (an object, so tests can replace `load` with a failing one). */
export const glossaryLoader = {
  load: (): Promise<GlossaryTextModule> => import('./glossary-text.tsx'),
};

let loaded: GlossaryTextModule | null = null;
let loading: Promise<GlossaryTextModule> | null = null;

/** PD-4: one load for every button; a failure is forgotten so the next try loads again. */
function loadOnce(): Promise<GlossaryTextModule> {
  loading ??= glossaryLoader.load().then(
    (text) => (loaded = text),
    (error: unknown) => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

/** Forgets the loaded text (tests start every case from the first opening). */
export function resetGlossaryLoad(): void {
  loaded = null;
  loading = null;
}

function GlossaryBody({ termId }: { termId: TermId }) {
  const t = useT();
  const { lang } = useShell();
  const [text, setText] = useState(loaded);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (text !== null || failed) return;
    let active = true;
    loadOnce().then(
      (m) => active && setText(m),
      (error: unknown) => {
        // OD-1: the place and the error name only, never content.
        console.warn('u43-glossary-failed', error instanceof Error ? error.name : 'unknown');
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [text, failed]);
  if (text !== null) return <text.GlossaryText termId={termId} lang={lang} />;
  if (failed) {
    return (
      <Box data-testid="glossary-failed">
        {t('u10.visual.glossary.failed')}{' '}
        <Button variant="inline-link" onClick={() => setFailed(false)} data-testid="glossary-retry">
          {t('u10.visual.glossary.retry')}
        </Button>
      </Box>
    );
  }
  return <Box data-testid="glossary-loading">{t('u10.visual.hero.loading')}</Box>;
}

export interface GlossaryPopoverProps {
  readonly termId: TermId;
  /** The visible name the button sits beside ("{name} 풀이"). */
  readonly name: string;
}

export function GlossaryPopover({ termId, name }: GlossaryPopoverProps) {
  const t = useT();
  return (
    <span data-testid="glossary-popover" data-term={termId}>
      <Popover
        triggerType="custom"
        dismissButton={false}
        size="small"
        content={<GlossaryBody termId={termId} />}
      >
        <Button
          variant="inline-icon"
          iconName="status-info"
          ariaLabel={t('u10.visual.glossary.trigger', { name })}
          data-testid="glossary-trigger"
        />
      </Popover>
    </span>
  );
}
