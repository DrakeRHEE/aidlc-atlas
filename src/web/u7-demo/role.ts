// Audience roles (BR57.1, BR57.2, NFR2.39): each role's first screen, and the browser storage of
// the chosen role. The role never leaves the browser and never changes menus or data access;
// a stored value that is not a known role id means "no role".
import { ROLE_IDS, type RoleId } from '../../shared/contracts/index.ts';

export const ROLE_STORAGE_KEY = 'atlas.role';

/** BR57.1 first screens; 'none' stays where it is. */
export const ROLE_HOMES: Readonly<Record<RoleId, string | null>> = {
  none: null,
  executive: '/',
  'team-lead': '/intents?status=in-flight',
  adoption: '/plugins?tab=status',
  auditor: '/decisions',
  developer: '/intents',
};

export const toRole = (value: unknown): RoleId =>
  typeof value === 'string' && (ROLE_IDS as readonly string[]).includes(value)
    ? (value as RoleId)
    : 'none';

/** The stored role, or null when the browser storage cannot be read (private mode etc.). */
export function readStoredRole(): RoleId | null {
  try {
    return toRole(window.localStorage.getItem(ROLE_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Saves the role; false when the browser storage cannot be written (kept in memory then). */
export function writeStoredRole(role: RoleId): boolean {
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    return true;
  } catch {
    return false;
  }
}

/** Replaces the current history entry (Back does not return to '/') and tells the router. */
export function replaceLocation(href: string): void {
  window.history.replaceState(null, '', href);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
