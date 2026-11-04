// Root component: language providers, shell state and the registered routes.
// U2 (BR13.5): the language can change at run time; Cloudscape's own texts follow it.
// U7: registered unit providers wrap the routed pages inside the shell state.
import Box from '@cloudscape-design/components/box';
import { I18nProvider } from '@cloudscape-design/components/i18n';
import enMessages from '@cloudscape-design/components/i18n/messages/all.en';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { useMemo, useState, type ReactNode } from 'react';
import { buildCatalog, CatalogContext, useT } from './messages.ts';
import type { Lang, UnitRegistration } from './registry.ts';
import { matchesRoute, useLocationState } from './router.ts';
import { ShellLayout } from './ShellLayout.tsx';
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
  const routes = registrations.flatMap((r) => r.routes);
  // Exact paths win over patterns with :params (U3).
  const route =
    routes.find((r) => r.path === pathname) ?? routes.find((r) => matchesRoute(r.path, pathname));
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

export function App(props: { registrations: readonly UnitRegistration[]; lang?: Lang }) {
  const [lang, setLang] = useState<Lang>(props.lang ?? 'ko');
  const catalog = useMemo(
    () => buildCatalog(props.registrations, lang),
    [props.registrations, lang],
  );
  return (
    <I18nProvider locale={lang} messages={[koMessages, enMessages]}>
      <CatalogContext.Provider value={catalog}>
        <ShellProvider registrations={props.registrations} lang={lang} onLangChange={setLang}>
          <UnitProviders registrations={props.registrations}>
            <RouteOutlet />
          </UnitProviders>
        </ShellProvider>
      </CatalogContext.Provider>
    </I18nProvider>
  );
}
