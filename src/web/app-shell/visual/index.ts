// U10 C25 VisualKit door: the shared semantic colours, the visual parts and the date formats.
// Other units import only this file (NFR11.2). VisualKit reads only the app shell's messages
// and context and never fetches data (BR83.2, NFR2.2; ESLint).
export {
  modelAgentColor,
  SEMANTIC_COLORS,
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
  ADOPTION_SYMBOLS,
  type AdoptionBadgeProps,
  type AdoptionBadgeState,
} from './AdoptionBadge.tsx';
export { Avatar, initialOf, type AvatarProps } from './Avatar.tsx';
// U22 (C43 additions, BR201-BR204): the delta chip, its pure display calculation, the
// empty-state kit and the two new value formats (whole money, hours with days).
export { DeltaChip, type DeltaChipProps } from './DeltaChip.tsx';
export {
  deltaDisplay,
  type Delta,
  type DeltaDisplay,
  type DeltaMeaning,
  type DeltaState,
} from './delta-format.ts';
export { EmptyStateKit, type EmptyStateAction, type EmptyStateKitProps } from './EmptyStateKit.tsx';
export {
  DecisionKindBadge,
  type DecisionKindBadgeProps,
  type DecisionKindLetter,
} from './DecisionKindBadge.tsx';
export { formatDateTime, formatRelative, type VisualLang } from './format.ts';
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
export { Skeleton, type SkeletonProps, type SkeletonShape } from './Skeleton.tsx';
export { Sparkline, type SparklineProps } from './Sparkline.tsx';
export { StatusBadge, type StatusBadgeProps } from './StatusBadge.tsx';
export { TraceGauge, type TraceGaugeProps } from './TraceGauge.tsx';
export { hoursWithDays, moneyWhole } from './value-format.ts';
