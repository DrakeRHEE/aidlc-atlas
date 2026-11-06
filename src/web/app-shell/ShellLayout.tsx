// The app frame: top bar (app name, data mode, slots for later units), menu, breadcrumbs,
// notices and content. Unit pages render their content inside this layout. U7: the registered
// split panel while it is open. U14: the app name is a link to the dashboard and appears only
// in the top bar (no menu header), and the top-bar slots follow their topBarOrder.
import AppLayout, { type AppLayoutProps } from '@cloudscape-design/components/app-layout';
import Box from '@cloudscape-design/components/box';
import BreadcrumbGroup from '@cloudscape-design/components/breadcrumb-group';
import Flashbar, { type FlashbarProps } from '@cloudscape-design/components/flashbar';
import SideNavigation from '@cloudscape-design/components/side-navigation';
import Spinner from '@cloudscape-design/components/spinner';
import SplitPanel from '@cloudscape-design/components/split-panel';
import { useState, type ReactNode } from 'react';
import { useT } from './messages.ts';
import { followHandler, useLocationState } from './router.ts';
import { useShell } from './shell-context.tsx';
import './top-bar.css';

/** U14: the position of the shell's data mode text among the top-bar slots. */
const DATA_MODE_ORDER = 15;

export interface Crumb {
  readonly text: string;
  readonly href: string;
}

export interface ShellLayoutProps {
  /** Extra navigation below the menu (for example the explorer tree). */
  readonly navigation?: ReactNode;
  readonly breadcrumbs?: readonly Crumb[];
  readonly children: ReactNode;
}

function useNotices(): FlashbarProps.MessageDefinition[] {
  const t = useT();
  const { statusMeta, errors, dismissError, registrations } = useShell();
  // Unit notices first (C13; U2: first run, switching, read failures). Registrations are
  // fixed for the app's life, so the hooks run in the same order every render.
  const unitNotices = registrations.flatMap((r) => (r.useNotices ? [...r.useNotices()] : []));
  const items: FlashbarProps.MessageDefinition[] = [...unitNotices];
  const failed = statusMeta?.failedSources ?? [];
  if (statusMeta?.partial) {
    items.push({
      id: 'partial',
      type: 'warning',
      header: t('u1.shell.partial.header', { count: failed.length }),
      content: (
        <ul data-testid="shell-partial-sources">
          {failed.map((f) => (
            <li key={f.sourceId}>
              {f.sourceId} — {t(`u1.shell.partial.reason.${f.reason}`)}
            </li>
          ))}
        </ul>
      ),
    });
  }
  for (const err of errors) {
    items.push({
      id: `error-${err.id}`,
      type: 'error',
      header: t('u1.shell.error.header'),
      content: (
        <>
          {t(err.messageKey)}
          {err.requestId !== null && (
            <Box variant="small" color="inherit" display="block">
              {t('u1.shell.error.requestId', { requestId: err.requestId })}
            </Box>
          )}
        </>
      ),
      dismissible: true,
      dismissLabel: t('u1.shell.error.dismiss'),
      onDismiss: () => dismissError(err.id),
    });
  }
  // NFR7.4 (U2): every notice is announced by screen readers (errors as alerts).
  return items.map((item) => ({ ariaRole: item.type === 'error' ? 'alert' : 'status', ...item }));
}

/**
 * U7 (BR59.1): the registered split panel. The panel element is passed only while it is open:
 * leaving it out while closed keeps Cloudscape from drawing its own open toggle, so the unit's
 * own start button is the one way in. Open state and preferences are always controlled (Cloudscape
 * does not allow switching from uncontrolled to controlled) and live in ShellProvider, because
 * route changes re-mount this layout.
 */
function useSplitPanelProps(): Partial<AppLayoutProps> {
  const t = useT();
  const { registrations, splitPanel, setSplitPanel } = useShell();
  const registered = registrations.find((r) => r.splitPanel)?.splitPanel;
  if (!registered) return {};
  const Content = registered.component;
  return {
    splitPanel: splitPanel.open ? (
      <SplitPanel header={t(registered.header)} closeBehavior="hide">
        <Content />
      </SplitPanel>
    ) : undefined,
    splitPanelOpen: splitPanel.open,
    splitPanelPreferences: { position: splitPanel.position },
    ...(splitPanel.size !== null ? { splitPanelSize: splitPanel.size } : {}),
    onSplitPanelToggle: (e) => setSplitPanel({ open: e.detail.open }),
    onSplitPanelResize: (e) => setSplitPanel({ size: e.detail.size }),
    onSplitPanelPreferencesChange: (e) => setSplitPanel({ position: e.detail.position }),
  };
}

export function ShellLayout({ navigation, breadcrumbs, children }: ShellLayoutProps) {
  const t = useT();
  const { registrations, statusMeta, status } = useShell();
  const splitPanelProps = useSplitPanelProps();
  const { pathname } = useLocationState();
  const switching =
    status !== null &&
    statusMeta !== null &&
    status.state === 'reading' &&
    status.settingsDataMode !== statusMeta.dataMode;
  const [navigationOpen, setNavigationOpen] = useState(true);
  const notices = useNotices();
  // U3: items are ordered by their `order` (default 50); sort keeps registration order on ties.
  const menu = registrations
    .flatMap((r) => r.menu)
    .map((m, i) => ({ m, i }))
    .sort((a, b) => (a.m.order ?? 50) - (b.m.order ?? 50) || a.i - b.i)
    .map(({ m }) => ({ type: 'link' as const, text: t(m.textKey), href: m.href }));

  // U14 (BR99.1): the slots in topBarOrder (default 50; ties keep registration order), with the
  // shell's own data mode text between the search (U3, 10) and the U2 controls (20).
  const topBar = [
    {
      order: DATA_MODE_ORDER,
      i: -1,
      node: (
        <span key="data-mode" className="atlas-top-bar__mode" data-testid="top-bar-data-mode">
          {t(`u1.shell.dataMode.${statusMeta?.dataMode ?? 'demo'}`)}
        </span>
      ),
    },
    ...registrations.flatMap((r, i) =>
      r.topBar ? [{ order: r.topBarOrder ?? 50, i, node: <r.topBar key={r.unit} /> }] : [],
    ),
  ].sort((a, b) => a.order - b.order || a.i - b.i);

  return (
    <>
      <header id="atlas-top-bar" className="atlas-top-bar">
        {/* U14 (BR99.4): the app name appears once, here, and opens the dashboard. */}
        <a
          href="/"
          className="atlas-top-bar__title"
          onClick={followHandler('/')}
          data-testid="top-bar-app-name"
        >
          {t('u1.shell.appName')}
        </a>
        {/* C13 top-bar slot: units add their controls here (U2: mode, settings, re-read). */}
        <div className="atlas-top-bar__slots" data-testid="top-bar-slots">
          {topBar.map((item) => item.node)}
        </div>
      </header>
      <AppLayout
        headerSelector="#atlas-top-bar"
        toolsHide
        {...splitPanelProps}
        navigationOpen={navigationOpen}
        onNavigationChange={(e) => setNavigationOpen(e.detail.open)}
        navigation={
          <div data-testid="shell-navigation">
            <SideNavigation
              activeHref={pathname}
              items={menu}
              onFollow={(e) => followHandler(e.detail.href)(e)}
            />
            {navigation}
          </div>
        }
        breadcrumbs={
          breadcrumbs && breadcrumbs.length > 0 ? (
            <div data-testid="explorer-breadcrumbs">
              <BreadcrumbGroup
                items={[...breadcrumbs]}
                onFollow={(e) => followHandler(e.detail.href)(e)}
              />
            </div>
          ) : undefined
        }
        notifications={
          notices.length > 0 ? (
            <div data-testid="shell-notices">
              <Flashbar items={notices} />
            </div>
          ) : undefined
        }
        content={
          switching ? (
            // BR7.3: while a mode switch is being read, the old mode's data is not shown.
            <Box textAlign="center" padding="xxl" data-testid="shell-switching">
              <Spinner size="large" /> {t('u1.shell.switching')}
            </Box>
          ) : (
            children
          )
        }
      />
    </>
  );
}
