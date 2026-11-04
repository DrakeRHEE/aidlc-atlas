// The explorer's selected scope lives in the URL query (orgKey, projectKey, spaceKey,
// intentKey, page), so the breadcrumb, tree and list all read one source.

export interface Scope {
  readonly orgKey?: string;
  readonly projectKey?: string;
  readonly spaceKey?: string;
  readonly intentKey?: string;
  readonly page: number;
}

const KEYS = ['orgKey', 'projectKey', 'spaceKey', 'intentKey'] as const;

export function parseScope(params: URLSearchParams): Scope {
  const scope: { -readonly [K in keyof Scope]: Scope[K] } = { page: 1 };
  for (const key of KEYS) {
    const value = params.get(key);
    if (value) scope[key] = value;
  }
  const page = Number(params.get('page'));
  if (Number.isInteger(page) && page > 1) scope.page = page;
  return scope;
}

/** U3 moved the explorer from '/' to '/explore' (the dashboard is the first screen). */
export const EXPLORER_PATH = '/explore';

/** href for a scope; page 1 is left out. */
export function scopeHref(scope: Partial<Scope>): string {
  const params = new URLSearchParams();
  for (const key of KEYS) {
    const value = scope[key];
    if (value) params.set(key, value);
  }
  if (scope.page !== undefined && scope.page > 1) params.set('page', String(scope.page));
  const query = params.toString();
  return query ? `${EXPLORER_PATH}?${query}` : EXPLORER_PATH;
}
