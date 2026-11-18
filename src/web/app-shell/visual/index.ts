// U10 C25 VisualKit door: the shared semantic colours, the visual parts and the date formats.
// Other units import only this file (NFR11.2). VisualKit reads only the app shell's messages
// and context and never fetches data (BR83.2, NFR2.2; ESLint).
// CI fix after U28 (NFR10.1): the value tables (SEMANTIC_COLORS, MODEL_AGENT_COLORS,
// AGENT_COLORS, ALL_THEME_VALUES with their tokens and hex values) live in theme-values.ts and
// are not re-exported here as values - a value re-export would put the token table back in the
// first-screen bundle (the C43 import-path rule). Only tests import theme-values.ts.
export {
  // U28 (BR262.1): the agent cost colours; modelAgentColor now means the model side only.
  agentColor,
  // U37 (BR374.2): the decision graph's person lane colours and its drawing-neutral grey.
  GRAPH_AUTO,
  PERSON_COLOR_COUNT,
  personColor,
  modelAgentColor,
  SEMANTIC_MEANINGS,
  semanticColor,
  type ColorRange,
  type SemanticColor,
  type SemanticColorDefinition,
  type SemanticMeaning,
  type ThemeColorValue,
} from './colors.ts';
// U16 (C37 additions, BR128.1): the AI-DLC adoption badge (symbol + words, never colour alone).
export {
  AdoptionBadge,
  ADOPTION_ICONS,
  ADOPTION_SYMBOLS,
  type AdoptionBadgeProps,
  type AdoptionBadgeState,
} from './AdoptionBadge.tsx';
export { Avatar, initialOf, type AvatarProps } from './Avatar.tsx';
// U22 (C43 additions, BR201-BR204): the delta chip, its pure display calculation, the
// empty-state kit and the two new value formats (whole money, hours with days).
// U25 (NFR10.251, performance-design.md section 4): DeltaChip and deltaDisplay are imported from
// their own files (DeltaChip.tsx, delta-format.ts), not through this index - a value re-export
// here makes the bundler keep both in the first-screen bundle once a lazy chunk uses them, so
// the `delta-chip` chunk could not take them. Their types are still re-exported.
export type { DeltaChipProps } from './DeltaChip.tsx';
export type { Delta, DeltaDisplay, DeltaMeaning, DeltaState } from './delta-format.ts';
// U28 (NFR11.281, performance-design.md section 2): EmptyStateKit is imported from its own file
// by the lazy `empty-states` chunk only, so only its types are re-exported here (the U25 way).
export type { EmptyStateAction, EmptyStateKitProps } from './EmptyStateKit.tsx';
export {
  DecisionKindBadge,
  type DecisionKindBadgeProps,
  type DecisionKindLetter,
} from './DecisionKindBadge.tsx';
// U42 (BR425.1): the settings field width wrapper (a class name only, no token table).
export { FieldWidth } from './FieldWidth.tsx';
export { formatDateTime, formatRelative, type VisualLang } from './format.ts';
// U43 (C61, BR437.1): the explanation button beside a metric name. Its text file
// (glossary-text.tsx) is never re-exported here: it loads only through the button's import().
export { GlossaryPopover, type GlossaryPopoverProps } from './GlossaryPopover.tsx';
export {
  HeroMetricCard,
  type HeroMetricCardProps,
  type HeroMetricStatus,
} from './HeroMetricCard.tsx';
// U14 (C25 additions, BR103.1, BR101.2): the shared number card and the relative time.
export { MetricCard, type MetricCardProps, type MetricCardTestIds } from './MetricCard.tsx';
// U17 (C25 additions, BR130.4): the gantt's plugin stage badge (symbol + words).
export {
  PluginStageBadge,
  PLUGIN_STAGE_MEANING,
  type PluginStageBadgeProps,
} from './PluginStageBadge.tsx';
export {
  RelativeTime,
  relativeTimeTexts,
  TOOLTIP_CLOSE_DELAY_MS,
  type RelativeTimeProps,
} from './RelativeTime.tsx';
export { Skeleton, ValueSkeleton, type SkeletonProps, type SkeletonShape } from './Skeleton.tsx';
export { Sparkline, type SparklineProps } from './Sparkline.tsx';
export { StatusBadge, type StatusBadgeProps } from './StatusBadge.tsx';
// U38 (C61, BR384.2-BR384.5, BR385.1, BR387.1): the tinted name-tag badge, the table cell parts
// (number cell and header, the empty mark, the one-line gauge cell) and the chart / table toggle.
export { TintedBadge, type TintedBadgeProps } from './TintedBadge.tsx';
export {
  cellNode,
  EmptyCell,
  NumberCell,
  NumberHeader,
  numberCell,
  numberColumn,
} from './NumberCell.tsx';
export { cellText, EMPTY_CELL } from './table-cells.ts';
export { GaugeCell, type GaugeCellProps } from './GaugeCell.tsx';
export { TableViewToggle, type TableViewToggleProps } from './TableViewToggle.tsx';
export { TraceGauge, type TraceGaugeProps } from './TraceGauge.tsx';
export { hoursWithDays, moneyWhole } from './value-format.ts';
