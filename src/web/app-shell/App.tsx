// Root component: language providers, shell state and the registered routes.
// U2 (BR13.5): the language can change at run time; Cloudscape's own texts follow it.
// U7: registered unit providers wrap the routed pages inside the shell state.
// U14: the shared minute tick (NowProvider) and the document title (DocumentTitle).
import Box from '@cloudscape-design/components/box';
import { I18nProvider } from '@cloudscape-design/components/i18n';
import enMessages from '@cloudscape-design/components/i18n/messages/all.en';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { useMemo, useState, type ReactNode } from 'react';
import { buildCatalog, CatalogContext, useT } from './messages.ts';
import type { Lang, UnitRegistration } from './registry.ts';
import { DocumentTitle, TitleTargetProvider } from './document-title.tsx';
import { NowProvider } from './now.tsx';
import { routeFor, useLocationState } from './router.ts';
import { PanelLiveRegion, ShellLayout } from './ShellLayout.tsx';
import { ShellProvider, useShell } from './shell-context.tsx';

function NotFoundPage() {
  const t = useT();
  return (
    <ShellLayout>
      <Box variant="p" data-testid="shell-not-found">
        {t('u1.shell.notFound')}
      </Box>
    </ShellLayout>
  );
}

function RouteOutlet() {
  const { registrations } = useShell();
  const { pathname } = useLocationState();
  // Exact paths win over patterns with :params (U3); the same rule finds the screen name of
  // the document title (U14 title.ts).
  const route = routeFor(
    pathname,
    registrations.flatMap((r) => r.routes),
  );
  if (!route) return <NotFoundPage />;
  const Page = route.component;
  return <Page />;
}

/**
 * U7: the registered providers around the routed pages, first registration outermost. They
 * sit inside ShellProvider and are mounted once, so their state survives route changes.
 */
function UnitProviders(props: { registrations: readonly UnitRegistration[]; children: ReactNode }) {
  return props.registrations.reduceRight<ReactNode>(
    (children, r) => (r.provider ? <r.provider key={r.unit}>{children}</r.provider> : children),
    props.children,
  );
}

export function App(props: {
  registrations: readonly UnitRegistration[];
  lang?: Lang;
  /** U14: a fixed "now" for tests (no minute timer runs). */
  now?: number;
}) {
  const [lang, setLang] = useState<Lang>(props.lang ?? 'ko');
  const catalog = useMemo(
    () => buildCatalog(props.registrations, lang),
    [props.registrations, lang],
  );
  return (
    <I18nProvider locale={lang} messages={[koMessages, enMessages]}>
      <CatalogContext.Provider value={catalog}>
        <ShellProvider registrations={props.registrations} lang={lang} onLangChange={setLang}>
          {/* U14: one shared minute tick and the document title, mounted once outside the
              routed pages (ShellLayout re-mounts on every route change). */}
          <NowProvider {...(props.now !== undefined ? { value: props.now } : {})}>
            <TitleTargetProvider>
              <DocumentTitle />
              {/* U19 (BR121.3): mounted once, so only a real content change is announced. */}
              <PanelLiveRegion />
              <UnitProviders registrations={props.registrations}>
                <RouteOutlet />
              </UnitProviders>
            </TitleTargetProvider>
          </NowProvider>
        </ShellProvider>
      </CatalogContext.Provider>
    </I18nProvider>
  );
}
