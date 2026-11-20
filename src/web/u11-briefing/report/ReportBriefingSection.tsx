// U45 the org briefing section of the report area (rules.md BR451.1, BR451.2, BR451.5, BR452.1;
// performance-design.md PD-2, PD-3; reliability-design.md RD-1; security-design.md SD-2, SD-5,
// SD-7; logical-components.md LC-12). In the `briefing-report` chunk: it imports the app shell,
// the api client, u11's entry messages and shared types only - never the briefing or anomalies
// folders - so its path holds neither chunk.
//   - The org GET once through useResource (keyed by the screen language, no failure log); while
//     the shown answer is generating one timer asks again after a second and keeps that answer over
//     the one it was asked from; a new snapshot keeps the last answer of the same path until the
//     new one comes, so the section never falls back to "loading" there.
//   - The section's lines (report-section.ts) go up with onSection whenever its signature changes
//     (a layout effect, so a later click sees them), and null when the place goes away.
//   - Read only: a container with the h2 head and the "AI 생성" badge, one text line each - the
//     evidence ids as text, no button - so PDF and PNG take it as it is. Every text is a React text
//     child; no Markdown, no HTML.
import Box from '@cloudscape-design/components/box';
import Container from '@cloudscape-design/components/container';
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { BriefingState } from '../../../shared/contracts/index.ts';
import { apiGet } from '../../api/client.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { useResource } from '../../app-shell/use-resource.ts';
import { TintedBadge } from '../../app-shell/visual/index.ts';
import type { ReportPartProps } from '../boundary.tsx';
import { useReportT } from './report-messages.ts';
import { exportOf, sectionOf } from './report-section.ts';

/** PD-2: the polling interval while generating (the card's value). */
export const REPORT_POLL_MS = 1_000;

/** An answer with the path it belongs to and the useResource answer it was laid over. */
interface Held {
  readonly path: string;
  readonly base: BriefingState | null;
  readonly value: BriefingState;
}

export default function ReportBriefingSection({ onSection, timeZone }: ReportPartProps) {
  const t = useReportT();
  const { lang } = useShell();
  const path = `/briefings?scope=org&lang=${lang}`;
  const load = useCallback(
    (signal: AbortSignal) => apiGet<BriefingState>(path, { signal }).then((a) => a.data),
    [path],
  );
  const resource = useResource(`u11-report-org:${lang}`, load);
  const [polled, setPolled] = useState<Held | null>(null);
  const [last, setLast] = useState<{ path: string; value: BriefingState } | null>(null);
  // Review R-01: a failed poll counts up, so the effect sets the next 1-second timer (PD-2).
  const [misses, setMisses] = useState(0);
  const base = resource.value;
  // PD-2 (1)-(4): the polled answer over its base, the resource answer, the last one shown of
  // this path (a new snapshot's key is on its way), else nothing yet.
  const answer =
    polled !== null && polled.path === path && polled.base === base
      ? polled.value
      : (base ?? (!resource.failed && last?.path === path ? last.value : null));
  if (answer !== null && (last?.value !== answer || last.path !== path)) {
    setLast({ path, value: answer });
  }
  const generating = answer?.state === 'generating';

  useEffect(() => {
    if (!generating) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      apiGet<BriefingState>(path, { signal: controller.signal }).then(
        (a) => setPolled({ path, base, value: a.data }),
        () => {
          if (!controller.signal.aborted) setMisses((n) => n + 1);
        },
      );
    }, REPORT_POLL_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [generating, answer, path, base, misses]);

  const section = sectionOf({ answer, failed: resource.failed }, t, timeZone, lang);
  const sent = useRef<string | null>(null);
  // RD-1: null when the place goes away (or the callback changes), so web-u8 never exports a
  // section of a place that is no longer drawn.
  useLayoutEffect(
    () => () => {
      sent.current = null;
      onSection?.(null);
    },
    [onSection],
  );
  useLayoutEffect(() => {
    if (sent.current === section.signature) return;
    sent.current = section.signature;
    onSection?.(exportOf(section));
  });

  return (
    <div
      data-testid="u11-report-briefing"
      data-state={section.state}
      aria-busy={section.state === 'loading' ? 'true' : undefined}
    >
      <Container
        header={
          <Header variant="h2" info={<TintedBadge text={section.badge} testId="u11-report-ai" />}>
            {section.title}
          </Header>
        }
      >
        <SpaceBetween size="xxs">
          {section.lines.map((line, i) => (
            <Box key={i} data-testid="u11-report-line">
              {line.label === '' ? '' : `${line.label}: `}
              {line.text}
              {line.evidenceIds.length === 0
                ? ''
                : ` (${section.evidenceWord}: ${line.evidenceIds.join(', ')})`}
            </Box>
          ))}
        </SpaceBetween>
      </Container>
    </div>
  );
}
