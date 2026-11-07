// U19 split panel owner rules (BR121.1, BR121.5, C36): pure functions deciding which
// registration owns the split panel. The shell treats ids as opaque strings (NFR11.191): it
// never compares them against unit names. "First registration" is index 0 in collection order
// (registry.ts sorts registration files by path).

/** The owner-relevant part of a SplitPanelRegistration. */
export interface PanelOwnerInfo {
  readonly id?: string | undefined;
}

/**
 * BR121.1: the registration `open(owner)` selects. An owner that is absent, not a string
 * (click-event protection for handler-passed `open`) or not a registered id keeps today's
 * first-registration behaviour.
 */
export function openTargetIndex(owner: unknown, panels: readonly PanelOwnerInfo[]): number {
  if (typeof owner !== 'string') return 0;
  const index = panels.findIndex((panel) => panel.id === owner);
  return index === -1 ? 0 : index;
}

/** The activeOwner id to record for `open(owner)` (null = the first registration). */
export function resolveOwnerId(owner: unknown, panels: readonly PanelOwnerInfo[]): string | null {
  return panels[openTargetIndex(owner, panels)]?.id ?? null;
}

/** The registration index a recorded activeOwner draws; null or an unknown id = the first. */
export function activeIndex(activeOwner: string | null, panels: readonly PanelOwnerInfo[]): number {
  return openTargetIndex(activeOwner, panels);
}

/**
 * The first other registration whose availability is true - the switch button's target
 * (BR121.2) and the handover target (BR121.5) - or null when none is available.
 */
export function otherAvailableIndex(active: number, available: readonly boolean[]): number | null {
  for (let index = 0; index < available.length; index += 1) {
    if (index !== active && available[index] === true) return index;
  }
  return null;
}

export type UnavailableActiveResolution =
  { readonly kind: 'handover'; readonly index: number } | { readonly kind: 'close' };

/**
 * BR121.5: when the active owner stops being available while the panel is open, the shell
 * hands the panel to another available registration, or closes it when none is available.
 */
export function resolveUnavailableActive(
  active: number,
  available: readonly boolean[],
): UnavailableActiveResolution {
  const index = otherAvailableIndex(active, available);
  return index === null ? { kind: 'close' } : { kind: 'handover', index };
}
