// U17 C25 PluginStageBadge (BR130.4, NFR3.2, NFR3.173): one gantt row's plugin attribution
// drawn as symbol + words. The hexagon ⬢ is aria-hidden decoration in the plugin colour and the
// badge text is always there, so a plugin stage is never told apart by colour alone. The text is
// React text only (NFR2.3) and the colour is a var(--atlas-*) reference (NFR2.13).
import { semanticColor } from './colors.ts';
import './visual-kit.css';

export const PLUGIN_STAGE_MEANING = 'plugin.stage' as const;

export interface PluginStageBadgeProps {
  /** The badge words, e.g. 'prd-doc 플러그인이 추가한 단계 (지금 꺼짐)'. */
  readonly text: string;
}

export function PluginStageBadge({ text }: PluginStageBadgeProps) {
  const color = semanticColor(PLUGIN_STAGE_MEANING);
  return (
    <span
      className="atlas-plugin-stage"
      data-testid="plugin-stage-badge"
      style={{ borderColor: color.graphic, color: color.text }}
    >
      <span
        aria-hidden="true"
        data-testid="plugin-stage-badge-icon"
        style={{ color: color.graphic }}
      >
        {color.glyph}
      </span>{' '}
      <span data-testid="plugin-stage-badge-text">{text}</span>
    </span>
  );
}
