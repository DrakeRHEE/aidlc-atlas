// The plugin screen ('/plugins', menu "플러그인"; W26-W28). U16 (BR128.1): four tabs - AI-DLC
// plugins (the default), 적용 현황, 사내 도구 and 버전 - with the tab and the filters in the
// address (?tab=), so back / forward and reloads keep them. An old ?tab=catalog link lands on
// the 사내 도구 tab (paths.ts). Only this frame is in the first-screen bundle: the tab bodies
// load through PluginsTabsBoundary's import() (NFR10.161).
// U38 (BR381.2): the title is the shared PageHeader (its description unchanged).
import SpaceBetween from '@cloudscape-design/components/space-between';
import Tabs from '@cloudscape-design/components/tabs';
import { useT } from '../app-shell/messages.ts';
import { PageHeader } from '../app-shell/PageHeader.tsx';
import { navigate, useLocationState } from '../app-shell/router.ts';
import { ShellLayout } from '../app-shell/ShellLayout.tsx';
import { pluginsHref, PLUGINS_PATH, readPluginsLocation, type PluginsTab } from './paths.ts';
import { PluginsTabsBoundary } from './PluginsTabsBoundary.tsx';

const TAB_ORDER: readonly PluginsTab[] = ['aidlc', 'status', 'internal', 'versions'];

export function PluginsPage() {
  const t = useT();
  const { params } = useLocationState();
  const location = readPluginsLocation(params);
  return (
    <ShellLayout
      breadcrumbs={[
        { text: t('u6.crumb.dashboard'), href: '/' },
        { text: t('u6.plugins.title'), href: PLUGINS_PATH },
      ]}
    >
      <div data-testid="u6-plugins-page">
        <SpaceBetween size="l">
          <PageHeader title={t('u6.plugins.title')} description={t('u6.plugins.description')} />
          <Tabs
            activeTabId={location.tab}
            onChange={({ detail }) =>
              navigate(pluginsHref({ tab: detail.activeTabId as PluginsTab }))
            }
            tabs={TAB_ORDER.map((tab) => ({
              id: tab,
              label: t(`u6.tab.${tab}`),
              content:
                location.tab === tab ? <PluginsTabsBoundary tab={tab} location={location} /> : null,
            }))}
          />
        </SpaceBetween>
      </div>
    </ShellLayout>
  );
}
