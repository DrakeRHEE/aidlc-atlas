// U11 intent detail tabs (BR84.1, BR84.2, interaction-spec IntentDetailTabs): Cloudscape Tabs
// with the five tabs (the trace tab only while a unit fills its slot). The address is the
// source of the open tab; Cloudscape draws only the open tab's content, so a tab opened again
// starts fresh and hidden content never sits in the document (demo highlights stay exact).
// Keyboard: Cloudscape's own (arrow keys between tabs, Enter).
import Tabs from '@cloudscape-design/components/tabs';
import type { ReactNode } from 'react';
import { useT } from '../app-shell/messages.ts';
import { visibleTabs, type DetailTab } from './detail-query.ts';

export interface DetailTabsProps {
  readonly tab: DetailTab;
  readonly hasTraceSlot: boolean;
  onChange(tab: DetailTab): void;
  /** The content of the open tab. */
  content(tab: DetailTab): ReactNode;
}

export function DetailTabs(props: DetailTabsProps) {
  const t = useT();
  const tabs = visibleTabs(props.hasTraceSlot);
  return (
    <div data-testid="u4-tabs">
      <Tabs
        ariaLabel={t('u4.tabs.label')}
        activeTabId={props.tab}
        onChange={({ detail }) => {
          const next = tabs.find((tab) => tab === detail.activeTabId);
          if (next && next !== props.tab) props.onChange(next);
        }}
        tabs={tabs.map((tab) => ({
          id: tab,
          label: t(`u4.tab.${tab}`),
          content: tab === props.tab ? props.content(tab) : null,
        }))}
      />
    </div>
  );
}
