// The plugin screen ('/plugins', menu "플러그인"; W26-W28): tabs Catalog / Status / Versions,
// the tab and filters kept in the address (?tab=), so back / forward and reloads keep them.
import Header from '@cloudscape-design/components/header';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Tabs from '@cloudscape-design/components/tabs';
import { useT } from '../app-shell/messages.ts';
import { navigate, useLocationState } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { CatalogTab } from './CatalogTab.tsx';
import { pluginsHref, PLUGINS_PATH, readPluginsLocation, type PluginsTab } from './paths.ts';
import { StatusTab } from './StatusTab.tsx';
import { VersionsTab } from './VersionsTab.tsx';

export function PluginsPage() {
  const t = useT();
  const { params } = useLocationState();
  const location = readPluginsLocation(params);
  const content = (tab: PluginsTab) => {
    if (location.tab !== tab) return null;
    if (tab === 'catalog') return <CatalogTab />;
    if (tab === 'status') return <StatusTab location={location} />;
    return <VersionsTab />;
  };
  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u6.crumb.dashboard'), href: '/' },
        { text: t('u6.plugins.title'), href: PLUGINS_PATH },
      ]}
    >
      <div data-testid="u6-plugins-page">
        <SpaceBetween size="l">
          <Header variant="h1" description={t('u6.plugins.description')}>
            {t('u6.plugins.title')}
          </Header>
          <Tabs
            activeTabId={location.tab}
            onChange={({ detail }) =>
              navigate(pluginsHref({ tab: detail.activeTabId as PluginsTab }))
            }
            tabs={(['catalog', 'status', 'versions'] as const).map((tab) => ({
              id: tab,
              label: t(`u6.tab.${tab}`),
              content: content(tab),
            }))}
          />
        </SpaceBetween>
      </div>
    </ShellLayout>
  );
}
