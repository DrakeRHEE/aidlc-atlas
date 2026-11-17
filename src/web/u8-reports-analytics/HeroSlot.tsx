// U12 dashboard hero (C26 number slot 'dashboard.hero'; BR89.3, BR89.4; frontend-components.md
// sections 1-4): the "핵심 지표" heading (h2, focus target of the onboarding card), the period
// line, four VisualKit HeroMetricCards and one [표로 보기] table of the eight weekly values.
// One request (/metrics/hero), again only when the snapshot dataVersion changes or after
// [다시 시도]. While it reloads the last values stay (aria-busy); a failed reload drops them
// for the error state so old numbers never look new (review R-05). No automatic retry.
// U25 (BR234.1-BR234.6; performance-design.md section 4; security-design.md sections 2-3): each
// card with a value and a valid delta shows a short DeltaChip right after its number, loaded
// lazily (`delta-chip` chunk) inside Suspense with no fallback and an error boundary that drops
// only the chip; the period line says "변화는 직전 8주 대비" when a chip is shown; the
// human-share card's secondary line is the leverage short form (aria-hidden) with the same
// numbers as a screen-reader sentence, or the earlier line when the leverage cannot be said.
// Everything comes from the same /metrics/hero answer - no new request.
// U39 (BR394.1-BR394.3, A-4): the "핵심 지표" heading is visually hidden (still the section's
// name), the period line moved below the cards in small type with the U38 TableViewToggle on
// its right, which swaps the four cards and the weekly table in one place (the focus stays on
// the toggle, one polite line says which view shows). The section itself is the onboarding
// card's focus target. Cards, values and table columns are unchanged.
// U43 (BR437.2): each of the four cards with data has the glossary button beside its label (not
// the loading / error frames, and not the leverage line, whose visible text is aria-hidden).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Table from '@cloudscape-design/components/table';
import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  HERO_METRIC_KINDS,
  type Delta,
  type HeroMetric,
  type HeroMetricKind,
  type HeroMetricsData,
  type HeroWeek,
} from '../../shared/contracts/index.ts';
import type { Translate } from '../app-shell/messages.ts';
import type { Lang } from '../app-shell/registry.ts';
import { useT } from '../app-shell/messages.ts';
import type { SlotProps } from '../app-shell/registry.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import type { TermId } from '../../shared/glossary/glossary.ts';
import {
  GlossaryPopover,
  HeroMetricCard,
  numberColumn,
  TableViewToggle,
  type HeroMetricCardProps,
} from '../app-shell/visual/index.ts';
import { fetchHeroMetrics, type ReportEnvelope } from './api.ts';
import { heroChipDelta, heroPeriodKey, leverageTexts } from './hero-chips.ts';
import './hero.css';
import {
  heroCardProps,
  heroLabel,
  heroTableRows,
  isHeroData,
  knownMetrics,
} from './hero-format.ts';

/** U25: the lazy chip chunk (a fixed import() path; tests replace the module). */
const loadHeroChip = () => import('./HeroDeltaChip.tsx');
type LazyChip = ReturnType<typeof lazy<(typeof import('./HeroDeltaChip.tsx'))['default']>>;

/**
 * U25 (performance-design.md section 4): when the chip chunk or a chip fails, only that chip
 * goes - the card, its number and the period line stay. No retry button (the chip is extra
 * information); the next visit loads it again. The error name only is logged, never content.
 */
class ChipBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown): void {
    console.warn('u25-hero-chip-failed', error instanceof Error ? error.name : 'unknown');
  }

  override render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}

/** BR234.2: the leverage short form for the eye and the same numbers as a sentence. */
function leverageLine(metric: HeroMetric, t: Translate, lang: Lang): ReactNode | null {
  const texts = leverageTexts(metric, t, lang);
  if (texts === null) return null;
  return (
    <span data-testid="hero-leverage">
      <span aria-hidden="true" data-testid="hero-leverage-visible">
        {texts.visible}
      </span>
      <span className="atlas-visually-hidden">{texts.spoken}</span>
    </span>
  );
}

/** U43 (BR437.2): the glossary term of each hero card (the leverage line gets none). */
const HERO_TERMS: Readonly<Record<HeroMetricKind, TermId>> = {
  'human-share': 'human-turn',
  cost: 'cost',
  'trace-rate': 'trace-rate',
  'automation-rate': 'automation-rate',
};

/** U25: the card props of one metric - the U12 props plus the chip and the leverage line. */
function cardOf(
  metric: HeroMetric,
  weeks: readonly HeroWeek[],
  chip: { delta: Delta | null; Chip: LazyChip },
  text: { t: Translate; lang: Lang },
): HeroMetricCardProps {
  const base = heroCardProps(metric, weeks, text.t, text.lang);
  const leverage = base.value === null ? null : leverageLine(metric, text.t, text.lang);
  const { Chip, delta } = chip;
  return {
    ...base,
    // U43 (BR437.2): the explanation button beside the label of a card with data only.
    labelAddon: <GlossaryPopover termId={HERO_TERMS[metric.kind]} name={base.label} />,
    ...(leverage !== null ? { secondary: leverage } : {}),
    ...(delta !== null
      ? {
          valueAside: (
            <ChipBoundary>
              <Suspense fallback={null}>
                <Chip delta={delta} />
              </Suspense>
            </ChipBoundary>
          ),
        }
      : {}),
  };
}

/** The heading's DOM id (the section's accessible name). */
export const HERO_HEADING_ID = 'dashboard-hero-heading';

/**
 * U39 (A-4): the section's DOM id. The U3 onboarding card moves the focus here after [닫기] (the
 * heading is visually hidden now); U3 cannot import this file (ESLint), so it names the same
 * literal.
 */
export const HERO_FOCUS_ID = 'dashboard-hero';

/** U39 (BR394.2): the switched region the [표로 보기] toggle controls. */
const HERO_VIEW_ID = 'dashboard-hero-view';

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

/**
 * The eight weekly values as one table. U39 (BR394.2): drawn in the cards' place while the
 * [표로 보기] toggle shows it - no expandable section, the focus stays on the toggle.
 */
function WeeksTable({ data }: { data: HeroMetricsData }) {
  const t = useT();
  const { lang } = useShell();
  const rows = heroTableRows(data, t, lang);
  const kinds = knownMetrics(data).map((m) => m.kind);
  const title = t('u8.hero.table.title');
  return (
    <div data-testid="hero-table-section">
      <h3 data-testid="hero-table-title">{title}</h3>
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
          // U38 (BR384.2, BR384.3): every metric column is an end-aligned number column; a
          // week without a value is the one empty mark.
          ...kinds.map((kind: HeroMetricKind) =>
            numberColumn({
              id: kind,
              header: heroLabel(kind, t),
              cell: (row: (typeof rows)[number]) => row.cells[kind] ?? null,
            }),
          ),
        ]}
      />
    </div>
  );
}

export function HeroSlot(_props: SlotProps) {
  const t = useT();
  const { lang } = useShell();
  const hero = useHeroLoad();
  // U25: one lazy chip component per mount (React.lazy keeps a failed import).
  const [Chip] = useState(() => lazy(loadHeroChip));
  // U39: component state only, so leaving the screen brings the cards back (as the fold did).
  const [tableShown, setTableShown] = useState(false);
  const hasData = hero.phase === 'ready' || hero.phase === 'refreshing';
  const metrics = hasData ? knownMetrics(hero.answer.data) : [];
  const chips = metrics.map(heroChipDelta);
  const cards: HeroMetricCardProps[] = hasData
    ? metrics.map((m, i) =>
        cardOf(m, hero.answer.data.weeks, { delta: chips[i] ?? null, Chip }, { t, lang }),
      )
    : placeholderCards(t, hero.phase === 'error' ? 'error' : 'loading');
  // U39 (BR394.2): the cards or the weekly table, one at a time in the same place.
  const showTable = hasData && tableShown;
  return (
    <section
      id={HERO_FOCUS_ID}
      tabIndex={-1}
      className="u8-hero"
      aria-labelledby={HERO_HEADING_ID}
      aria-busy={hero.phase === 'loading' || hero.phase === 'refreshing'}
      data-testid="hero"
      data-phase={hero.phase}
    >
      {/* U39 (BR394.1, A-4): the section's name for screen readers only; not a focus target. */}
      <h2 id={HERO_HEADING_ID} className="atlas-visually-hidden" data-testid="hero-heading">
        {t('u8.hero.title')}
      </h2>
      <SpaceBetween size="s">
        <div id={HERO_VIEW_ID} data-testid="hero-view">
          {showTable ? (
            <WeeksTable data={hero.answer.data} />
          ) : (
            // 300 keeps a 1280px collapsed-sidebar viewport at three hero columns (cards ~280px
            // wide, the pre-collapse width), where the turn-wait secondary line stays under the
            // 144px card cap on Linux font metrics too; 240 packed four ~242px columns there, one
            // wrapped line over the cap. 900px keeps 2x2 and a 1600px viewport keeps four.
            <ColumnLayout columns={4} minColumnWidth={300}>
              {cards.map((card) => (
                <HeroMetricCard key={card.label} {...card} />
              ))}
            </ColumnLayout>
          )}
        </div>
        {hasData && (
          // U39 (BR394.2): below the cards - the period (small, secondary) and the toggle.
          <div className="u8-hero__foot">
            <Box variant="small" color="text-body-secondary" data-testid="hero-period">
              {t(heroPeriodKey(chips), {
                mode: t(`u8.hero.mode.${hero.answer.meta.dataMode === 'real' ? 'real' : 'demo'}`),
                timeZone: hero.answer.meta.timeZone,
              })}
            </Box>
            <span data-testid="hero-table-toggle">
              <TableViewToggle
                showTable={showTable}
                onToggle={() => setTableShown((shown) => !shown)}
                controls={HERO_VIEW_ID}
                otherView="cards"
              />
            </span>
          </div>
        )}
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
