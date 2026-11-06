// U14 document title (BR99.2, NFR6.52, NFR2.53, performance-design.md section 4): pure
// functions the app shell's DocumentTitle uses. The shell is the one place that writes
// document.title; this file only finds the screen name of a path and builds the text.
// Pure (tested in the node project, ESLint keeps React and Cloudscape out). It also holds the
// route pattern match, which router.ts re-exports, so the routed page and its title can never
// disagree about which route a path belongs to.

/** The fields of a route registration this file reads. */
export interface TitledRoute {
  readonly path: string;
  /** Message key of the screen name; without it, the menu item with the same href. */
  readonly titleKey?: string;
}

/** The fields of a menu item this file reads. */
export interface TitledMenuItem {
  readonly textKey: string;
  readonly href: string;
}

/**
 * U3: true when a route pattern matches a pathname. Segments starting with ':' match any one
 * non-empty segment (keys are URL-encoded into one segment, so '/' inside a key is %2F).
 */
export function matchesRoute(pattern: string, pathname: string): boolean {
  if (pattern === pathname) return true;
  const want = pattern.split('/');
  const got = pathname.split('/');
  if (want.length !== got.length) return false;
  return want.every((segment, i) =>
    segment.startsWith(':') ? (got[i] ?? '') !== '' : segment === got[i],
  );
}

/** The route of a pathname: an exact path wins over a pattern with :params (U3). */
export function routeFor<R extends { readonly path: string }>(
  pathname: string,
  routes: readonly R[],
): R | undefined {
  return (
    routes.find((r) => r.path === pathname) ?? routes.find((r) => matchesRoute(r.path, pathname))
  );
}

/**
 * Message key of the screen name of a pathname: the route's titleKey, else the text of the
 * menu item whose href is the route's path; null for an unknown path or a route with neither
 * (the title is then the app name alone).
 */
export function screenKeyFor(
  pathname: string,
  routes: readonly TitledRoute[],
  menu: readonly TitledMenuItem[],
): string | null {
  const route = routeFor(pathname, routes);
  if (route === undefined) return null;
  if (route.titleKey !== undefined && route.titleKey !== '') return route.titleKey;
  return menu.find((m) => m.href === route.path)?.textKey ?? null;
}

/**
 * BR99.2: "<target> · <screen> — <app>" on a detail screen once its name has come,
 * "<screen> — <app>" before that (or for a 404), and "<app>" for an unknown path. The target
 * is record text and stays text (document.title is assigned a string, never parsed).
 */
export function documentTitle(
  screenName: string | null,
  target: string | null,
  appName: string,
): string {
  if (screenName === null || screenName === '') return appName;
  const name = target?.trim() ?? '';
  return name === '' ? `${screenName} — ${appName}` : `${name} · ${screenName} — ${appName}`;
}
