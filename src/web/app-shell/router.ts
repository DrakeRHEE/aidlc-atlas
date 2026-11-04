// Minimal history-based router: the location (path + query) is the single source of
// navigation state, so back/forward and reloads keep the selected scope.
import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const notify = (): void => {
  for (const listener of listeners) listener();
};

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener('popstate', notify);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('popstate', notify);
  };
}

const snapshot = (): string => window.location.pathname + window.location.search;

export function navigate(href: string): void {
  if (href === snapshot()) return;
  window.history.pushState(null, '', href);
  notify();
}

export interface LocationState {
  readonly pathname: string;
  readonly params: URLSearchParams;
}

export function useLocationState(): LocationState {
  const value = useSyncExternalStore(subscribe, snapshot, snapshot);
  const url = new URL(value, 'http://local');
  return { pathname: url.pathname, params: url.searchParams };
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

/** U3: the decoded value of the path segment at `index` (0 = the first after '/'). */
export function routeParam(pathname: string, index: number): string | null {
  const segment = pathname.split('/')[index + 1];
  if (segment === undefined || segment === '') return null;
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

/** Cloudscape follow events: keep in-app links in the router instead of reloading. */
export function followHandler(href: string) {
  return (event: { preventDefault: () => void }): void => {
    event.preventDefault();
    navigate(href);
  };
}
