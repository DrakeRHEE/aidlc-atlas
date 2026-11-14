// The app frame: top bar (app name, data mode, slots for later units), menu, breadcrumbs,
// notices and content. Unit pages render their content inside this layout. U7: the registered
// split panel while it is open. U14: the app name is a link to the dashboard and appears only
// in the top bar (no menu header), and the top-bar slots follow their topBarOrder.
import AppLayout, { type AppLayoutProps } from '@cloudscape-design/components/app-layout';
import Box from '@cloudscape-design/components/box';
import BreadcrumbGroup from '@cloudscape-design/components/breadcrumb-group';
import Button from '@cloudscape-design/components/button';
import Flashbar, { type FlashbarProps } from '@cloudscape-design/components/flashbar';
import LiveRegion from '@cloudscape-design/components/live-region';
import SideNavigation from '@cloudscape-design/components/side-navigation';
import Spinner from '@cloudscape-design/components/spinner';
import SplitPanel from '@cloudscape-design/components/split-panel';
import { useEffect, useState, type ReactNode } from 'react';
import { useT } from './messages.ts';
import { followHandler, useLocationState } from './router.ts';
import { useShell } from './shell-context.tsx';
import { activeIndex, otherAvailableIndex, resolveUnavailableActive } from './split-panel-owner.ts';
import { formatDateTime } from './visual/index.ts';
import './top-bar.css';

/** U14: the position of the shell's data mode text among the top-bar slots. */
const DATA_MODE_ORDER = 15;

/**
 * U38 (BR381.1, SG-14): every screen's content is at most 1440 px wide, centred with side margins
 * beyond it (the dashboard's earlier own value, now the default of every screen).
 */
export const CONTENT_MAX_WIDTH = 1440;

export interface Crumb {
  readonly text: string;
  readonly href: string;
}

export interface ShellLayoutProps {
  /** Extra navigation below the menu (for example the explorer tree). */
  readonly navigation?: ReactNode;
  readonly breadcrumbs?: readonly Crumb[];
  /**
   * U24 (BR225.2, FD review R-06): the content's maximum width in pixels, centred with side
   * margins beyond it. U38 (BR381.1): defaults to CONTENT_MAX_WIDTH (1440) for every screen; no
   * screen passes its own value.
   */
  readonly maxContentWidth?: number;
  readonly children: ReactNode;
}

/** U31 (BR317.2): a UTC instant in the screen language and this computer's time zone. */
const shownTime = (iso: string, lang: 'ko' | 'en'): string =>
  formatDateTime(iso, lang, Intl.DateTimeFormat().resolvedOptions().timeZone);

function useNotices(): FlashbarProps.MessageDefinition[] {
  const t = useT();
  const { statusMeta, errors, dismissError, registrations, lang } = useShell();
  // Unit notices first (C13; U2: first run, switching, read failures). Registrations are
  // fixed for the app's life, so the hooks run in the same order every render.
  const unitNotices = registrations.flatMap((r) => (r.useNotices ? [...r.useNotices()] : []));
  const items: FlashbarProps.MessageDefinition[] = [...unitNotices];
  const failed = statusMeta?.failedSources ?? [];
  const stale = statusMeta?.staleSources ?? [];
  // U31 (BR311.8): partial is also true while a source is read; this notice is the failed ones.
  if (failed.length > 0) {
    const lastGood = new Map(
      stale.filter((s) => s.cause === 'failed').map((s) => [s.sourceId, s.lastGoodAt] as const),
    );
    items.push({
      id: 'partial',
      type: 'warning',
      header: t('u1.shell.partial.header', { count: failed.length }),
      content: (
        <ul data-testid="shell-partial-sources">
          {failed.map((f) => {
            const at = lastGood.get(f.sourceId);
            return (
              <li key={f.sourceId}>
                {f.sourceId} — {t(`u1.shell.partial.reason.${f.reason}`)}
                {at !== undefined &&
                  ` · ${t('u1.shell.partial.lastGood', { time: shownTime(at, lang) })}`}
              </li>
            );
          })}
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
 * U19 (BR121, C36): several units may register; the shell draws the active owner's content.
 * The switch button shows only while the other side's useAvailable() is true (BR121.2), an
 * active owner that stops being available hands the panel over or closes it (BR121.5), and the
 * size and position stay one shared value (BR121.4). With one registration (no id, no
 * useAvailable) everything behaves exactly as before.
 */
function useSplitPanelProps(): Partial<AppLayoutProps> {
  const t = useT();
  const {
    registrations,
    splitPanel,
    setSplitPanel,
    splitPanelOwner,
    setSplitPanelOwner,
    splitPanelTitles,
  } = useShell();
  const panels = registrations.flatMap((r) => (r.splitPanel ? [r.splitPanel] : []));
  // Registrations are fixed for the app's life, so these hooks run in the same order on each
  // render (the useNotices rule). A registration without useAvailable is always available.
  const available = panels.map((p) => (p.useAvailable ? p.useAvailable() : true));
  const active = activeIndex(splitPanelOwner, panels);
  const registered = panels[active];
  const activeAvailable = available[active] ?? true;
  const availableKey = available.join(',');
  // BR121.5: an active owner whose useAvailable() turned false hands the panel to another
  // available registration (panel stays open), or closes the panel when none is available.
  useEffect(() => {
    if (!splitPanel.open || registered === undefined || activeAvailable) return;
    const resolution = resolveUnavailableActive(
      active,
      availableKey.split(',').map((flag) => flag === 'true'),
    );
    if (resolution.kind === 'handover') setSplitPanelOwner(panels[resolution.index]?.id ?? null);
    else setSplitPanel({ open: false });
    // `panels` derives from the fixed registrations; availableKey carries the hook results.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [splitPanel.open, active, activeAvailable, availableKey, setSplitPanel, setSplitPanelOwner]);
  if (!registered) return {};
  const Content = registered.component;
  // BR121.2: the switch target is the first other available registration; the button carries
  // the hidden side's switchLabel.
  const switchTargetIndex = otherAvailableIndex(active, available);
  const switchTarget = switchTargetIndex === null ? null : panels[switchTargetIndex];
  const headerText = splitPanelTitles[registered.id ?? ''] ?? t(registered.header);
  return {
    splitPanel: splitPanel.open ? (
      <SplitPanel header={headerText} closeBehavior="hide">
        {switchTarget?.switchLabel !== undefined && (
          <Box margin={{ bottom: 's' }} data-testid="shell-panel-switch">
            <Button
              onClick={() => setSplitPanelOwner(switchTarget.id ?? null)}
              data-testid="shell-panel-switch-button"
            >
              {t(switchTarget.switchLabel)}
            </Button>
          </Box>
        )}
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

/**
 * U19 (BR121.3): one polite live line naming the now-visible panel content. Mounted once by
 * App (not by the re-mounting ShellLayout), so a route change never re-announces an unchanged
 * text; the line is empty while the panel is closed (the region exists on every screen).
 */
export function PanelLiveRegion() {
  const t = useT();
  const { registrations, splitPanel, splitPanelOwner, splitPanelTitles } = useShell();
  const panels = registrations.flatMap((r) => (r.splitPanel ? [r.splitPanel] : []));
  const registered = panels[activeIndex(splitPanelOwner, panels)];
  const text =
    splitPanel.open && registered !== undefined
      ? t('u1.shell.panel.live', {
          content: splitPanelTitles[registered.id ?? ''] ?? t(registered.header),
        })
      : '';
  return (
    <div data-testid="shell-panel-live">
      <LiveRegion hidden>{text}</LiveRegion>
    </div>
  );
}

/**
 * U21 (BR132.2, NFR6.212): the navigation's start state - open at 1600px and wider, collapsed
 * below (the mockup threshold), read from matchMedia exactly ONCE. Without matchMedia, or when
 * it throws, the shell starts open - today's behaviour, so the render never fails on it.
 */
export function initialNavigationOpen(): boolean {
  try {
    return typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 1600px)').matches
      : true;
  } catch {
    return true;
  }
}

export function ShellLayout({
  navigation,
  breadcrumbs,
  maxContentWidth = CONTENT_MAX_WIDTH,
  children,
}: ShellLayoutProps) {
  const t = useT();
  const { registrations, statusMeta, status } = useShell();
  const splitPanelProps = useSplitPanelProps();
  const { pathname } = useLocationState();
  const switching =
    status !== null &&
    statusMeta !== null &&
    status.state === 'reading' &&
    status.settingsDataMode !== statusMeta.dataMode;
  // U21 (BR132.2, NFR1.215): the INITIAL value is read once at mount (lazy initializer, no
  // resize listener); afterwards the value follows the person's own toggling, not persisted.
  const [navigationOpen, setNavigationOpen] = useState(initialNavigationOpen);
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
        maxContentWidth={maxContentWidth}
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
