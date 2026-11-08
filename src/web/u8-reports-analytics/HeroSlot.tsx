// U12 dashboard hero (C26 number slot 'dashboard.hero'; BR89.3, BR89.4; frontend-components.md
// sections 1-4): the "핵심 지표" heading (h2, focus target of the onboarding card), the period
// line, four VisualKit HeroMetricCards and one [표로 보기] table of the eight weekly values.
// One request (/metrics/hero), again only when the snapshot dataVersion changes or after
// [다시 시도]. While it reloads the last values stay (aria-busy); a failed reload drops them
// for the error state so old numbers never look new (review R-05). No automatic retry.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import ExpandableSection from '@cloudscape-design/components/expandable-section';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  HERO_METRIC_KINDS,
  type HeroMetricKind,
  type HeroMetricsData,
} from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { HeroMetricCard, type HeroMetricCardProps } from '../app-shell/visual/index.ts';
import { fetchHeroMetrics, type ReportEnvelope } from './api.ts';
import {
  heroCardProps,
  heroLabel,
  heroTableRows,
  isHeroData,
  knownMetrics,
} from './hero-format.ts';

/**
 * The heading's DOM id. The U3 onboarding card moves the focus here after [닫기]; U3 cannot
 * import this file (ESLint), so it names the same literal.
 */
export const HERO_HEADING_ID = 'dashboard-hero-heading';

type HeroLoad =
  | { readonly phase: 'loading' }
  | { readonly phase: 'error' }
  | {
      readonly phase: 'ready' | 'refreshing';
      readonly answer: ReportEnvelope<HeroMetricsData>;
    };

/** BR89.4: one request per dataVersion (and per retry); the last good answer while reloading. */
export function useHeroLoad(): HeroLoad & { retry(): void } {
  const { dataVersion } = useShell();
  const [tick, setTick] = useState(0);
  const key = `${dataVersion}#${tick}`;
  const [state, setState] = useState<{
    key: string;
    answer: ReportEnvelope<HeroMetricsData> | null;
  } | null>(null);
  useEffect(() => {
    let active = true;
    fetchHeroMetrics().then(
      (answer) => {
        if (!active) return;
        setState({ key, answer: isHeroData(answer.data) ? answer : null });
      },
      () => {
        if (active) setState({ key, answer: null });
      },
    );
    return () => {
      active = false;
    };
  }, [key]);
  const retry = useCallback(() => setTick((n) => n + 1), []);
  if (state === null) return { phase: 'loading', retry };
  if (state.key === key) {
    return state.answer
      ? { phase: 'ready', answer: state.answer, retry }
      : { phase: 'error', retry };
  }
  // A new request is on its way: keep the last good values, else show loading.
  return state.answer
    ? { phase: 'refreshing', answer: state.answer, retry }
    : { phase: 'loading', retry };
}

/** Cards of a state without data (loading, error): the four labels and meanings only. */
function placeholderCards(
  t: ReturnType<typeof useT>,
  status: 'loading' | 'error',
): HeroMetricCardProps[] {
  return HERO_METRIC_KINDS.map((kind) => ({
    label: heroLabel(kind, t),
    value: null,
    secondary: '',
    meaning: '',
    points: [],
    status,
  }));
}

function WeeksTable({ data }: { data: HeroMetricsData }) {
  const t = useT();
  const { lang } = useShell();
  const [open, setOpen] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const focusTitle = useRef(false);
  useEffect(() => {
    if (open && focusTitle.current) {
      focusTitle.current = false;
      titleRef.current?.focus();
    }
  }, [open]);
  const rows = heroTableRows(data, t, lang);
  const kinds = knownMetrics(data).map((m) => m.kind);
  const title = t('u8.hero.table.title');
  return (
    <div data-testid="hero-table-section">
      <ExpandableSection
        headerText={t('u8.hero.table.show')}
        expanded={open}
        onChange={({ detail }) => {
          focusTitle.current = detail.expanded;
          setOpen(detail.expanded);
        }}
        data-testid="hero-table-toggle"
      >
        <h3 ref={titleRef} tabIndex={-1} data-testid="hero-table-title">
          {title}
        </h3>
        <Table
          variant="embedded"
          trackBy="weekStart"
          ariaLabels={{ tableLabel: title }}
          items={rows}
          columnDefinitions={[
            {
              id: 'week',
              header: t('u8.hero.table.week'),
              isRowHeader: true,
              cell: (row) => row.week,
            },
            ...kinds.map((kind: HeroMetricKind) => ({
              id: kind,
              header: heroLabel(kind, t),
              cell: (row: (typeof rows)[number]) => row.cells[kind] ?? '',
            })),
          ]}
        />
      </ExpandableSection>
    </div>
  );
}

export function HeroSlot(_props: SlotProps) {
  const t = useT();
  const { lang } = useShell();
  const hero = useHeroLoad();
  const hasData = hero.phase === 'ready' || hero.phase === 'refreshing';
  const cards: HeroMetricCardProps[] = hasData
    ? knownMetrics(hero.answer.data).map((m) => heroCardProps(m, hero.answer.data.weeks, t, lang))
    : placeholderCards(t, hero.phase === 'error' ? 'error' : 'loading');
  return (
    <section
      aria-labelledby={HERO_HEADING_ID}
      aria-busy={hero.phase === 'loading' || hero.phase === 'refreshing'}
      data-testid="hero"
      data-phase={hero.phase}
    >
      <SpaceBetween size="s">
        <div>
          <h2 id={HERO_HEADING_ID} tabIndex={-1} data-testid="hero-heading">
            {t('u8.hero.title')}
          </h2>
          {hasData && (
            <Box color="text-body-secondary" data-testid="hero-period">
              {t('u8.hero.period', {
                mode: t(`u8.hero.mode.${hero.answer.meta.dataMode === 'real' ? 'real' : 'demo'}`),
                timeZone: hero.answer.meta.timeZone,
              })}
            </Box>
          )}
        </div>
        {/* 300 keeps a 1280px collapsed-sidebar viewport at three hero columns (cards ~280px wide,
            the pre-collapse width), where the turn-wait secondary line stays under the 144px
            card cap on Linux font metrics too; 240 packed four ~242px columns there, one
            wrapped line over the cap. 900px keeps 2x2 and a 1600px viewport keeps four. */}
        <ColumnLayout columns={4} minColumnWidth={300}>
          {cards.map((card) => (
            <HeroMetricCard key={card.label} {...card} />
          ))}
        </ColumnLayout>
        {hasData && <WeeksTable data={hero.answer.data} />}
        {hero.phase === 'error' && (
          <SpaceBetween direction="horizontal" size="s" alignItems="center">
            <Box color="text-status-error" data-testid="hero-error">
              {t('u8.hero.error')}
            </Box>
            <Button onClick={hero.retry} data-testid="hero-retry">
              {t('u8.hero.retry')}
            </Button>
          </SpaceBetween>
        )}
      </SpaceBetween>
    </section>
  );
}
