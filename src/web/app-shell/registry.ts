// C13 registrations: every unit folder src/web/u<n>-*/ holds one register.ts whose default
// export describes its routes, menu items and messages. The shell gathers them without
// knowing unit names, so adding a unit never changes shell files.
import type { FlashbarProps } from '@cloudscape-design/components/flashbar';
import type { ComponentType, ReactNode } from 'react';
import type { ReportExportSection } from '../../shared/contracts/index.ts';

export type Lang = 'ko' | 'en';
export type MessageBundle = Readonly<Record<string, string>>;

export interface RouteRegistration {
  /**
   * Exact pathname, e.g. '/'. U3: a segment written ':name' matches any one non-empty
   * segment (e.g. '/projects/:projectKey'); pages read it with routeParam().
   */
  readonly path: string;
  readonly component: ComponentType;
  /**
   * U14 (BR99.2): message key of the screen name in the document title; without it, the
   * text of the menu item with the same href, else the app name alone.
   */
  readonly titleKey?: string;
}

export interface MenuItemRegistration {
  readonly textKey: string;
  readonly href: string;
  /** U3: menu position, lower first (default 50); equal positions keep registration order. */
  readonly order?: number;
}

/** U3 (C13 number slots): what a slot component receives. */
export interface SlotProps {
  readonly slotId: string;
  /** Keys of the item the slot belongs to (for example projectKey, spaceKey, intentKey). */
  readonly context: Readonly<Record<string, string>>;
  /**
   * U45 (ADR-U45-1, BR454.1): the report section callback - only `reports.org-briefing` gets and
   * uses it (the unescaped section, or null when the place goes away).
   */
  readonly onSection?: (section: ReportExportSection | null) => void;
}

/** A slot filler; table-column slots may name their header's message key. */
export type SlotComponent = ComponentType<SlotProps> & { readonly headerKey?: string };

/**
 * U24 (C42): one item of a card-list slot. C42's registration-item `render(ctx)` maps onto the
 * existing SlotComponent (SlotProps.context carries the C42 SlotContext, e.g. intentKey); line
 * and block slots keep the single `slots` map, only card-list slots take a list.
 */
export interface SlotListItem {
  /** Vertical order key, lower first; equal orders keep the registration collection order. */
  readonly order: number;
  readonly component: SlotComponent;
}

/**
 * U24 (C42, FD review R-03): block slots hold exactly one filler - a second registration of
 * one of these ids is a collection error, not a silent "first one wins".
 */
export const BLOCK_SLOT_IDS: readonly string[] = ['dashboard.lead'];

/**
 * A notice for the shell's Flashbar (the screen reader alert region, NFR7.4). U39 (BR392.4,
 * SC-6): `placement: 'inline'` draws an `info` notice as an Alert at the top of the content
 * instead (no alert role); any other type stays in the Flashbar. Absent = 'flashbar'.
 */
export type ShellNotice = FlashbarProps.MessageDefinition & {
  readonly placement?: 'flashbar' | 'inline';
};

/** U39 (BR391.6): one of several top-bar items a unit may register. */
export interface TopBarItemRegistration {
  /** Unique within the unit; the shell keys the item by unit and id. */
  readonly id: string;
  readonly component: ComponentType;
  /** Position among all top-bar items, lower first (the topBarOrder scale). */
  readonly order: number;
}

/**
 * U7 (BR59.1): a unit's content for the app layout's split panel. The shell draws it only
 * while the panel is open (useSplitPanel().open()); with one registering unit it is that one.
 * U19 (C36, BR121): several units may register. All new fields are optional - a registration
 * without them behaves exactly as before. The shell treats `id` as an opaque string.
 */
export interface SplitPanelRegistration {
  readonly component: ComponentType;
  /** Message key of the split panel's header text. */
  readonly header: string;
  /** U19 (BR121.1): the owner id `open(owner)` names; absent = reachable as first only. */
  readonly id?: string;
  /**
   * U19 (BR121.2, BR121.5): whether this content has something to show - a hook, run inside
   * the unit's provider on every shell render; it must never throw. Absent = always available.
   */
  readonly useAvailable?: () => boolean;
  /** U19 (BR121.2): message key of the switch button shown while this side is hidden. */
  readonly switchLabel?: string;
}

export interface UnitRegistration {
  /** Unit name, e.g. 'u1-walking-skeleton'. Message keys start with its short id (u1.). */
  readonly unit: string;
  readonly routes: readonly RouteRegistration[];
  readonly menu: readonly MenuItemRegistration[];
  readonly messages: Readonly<Record<Lang, MessageBundle>>;
  /** C13 top-bar slot (U2 fills it with mode, language, theme and re-read controls). */
  readonly topBar?: ComponentType;
  /**
   * U14 (BR99.1): position of the top-bar slot, lower first (default 50, like the menu
   * order); equal positions keep registration order.
   */
  readonly topBarOrder?: number;
  /**
   * U39 (BR391.6): more top-bar items of this unit, sorted together with every `topBar` (ties
   * keep registration order, then the order within this list).
   */
  readonly topBarItems?: readonly TopBarItemRegistration[];
  /**
   * A hook returning this unit's shell notices. Registrations are fixed for the app's life,
   * so the shell calls every unit's hook in the same order on each render.
   */
  readonly useNotices?: () => readonly ShellNotice[];
  /**
   * U3 (C13 number-slots): components a unit puts into U3's number slots, by slot id
   * (e.g. 'dashboard.card.cost'). A slot nobody fills is not shown (BR24.2).
   */
  readonly slots?: Readonly<Record<string, SlotComponent>>;
  /**
   * U24 (C42): items a unit puts into card-list slots, by slot id (e.g.
   * 'dashboard.right-column'). Several units may add items; the slot owner draws them all in
   * `order` (see slotListItems). A card-list slot nobody fills is not shown.
   */
  readonly slotLists?: Readonly<Record<string, readonly SlotListItem[]>>;
  /** U7 (BR59.1): the split panel content (see SplitPanelRegistration). */
  readonly splitPanel?: SplitPanelRegistration;
  /**
   * U7: a provider the shell wraps around the routed pages, inside its own state. Pages and
   * their layout re-mount on every route change; state that must survive that lives here.
   */
  readonly provider?: ComponentType<{ readonly children: ReactNode }>;
}

const isRegistration = (value: unknown): value is UnitRegistration => {
  const r = value as Partial<UnitRegistration> | null;
  return (
    typeof r === 'object' &&
    r !== null &&
    typeof r.unit === 'string' &&
    Array.isArray(r.routes) &&
    Array.isArray(r.menu) &&
    typeof r.messages === 'object'
  );
};

/** Validates and orders registration modules (keyed by file path, as import.meta.glob gives). */
export function collectRegistrations(modules: Record<string, unknown>): UnitRegistration[] {
  const registrations = Object.keys(modules)
    .sort()
    .map((path) => {
      const value = (modules[path] as { default?: unknown } | undefined)?.default;
      if (!isRegistration(value)) {
        throw new Error(`${path}: the default export is not a unit registration`);
      }
      return value;
    });
  const owner = new Map<string, string>();
  for (const reg of registrations) {
    const prefix = `${reg.unit.split('-')[0] ?? reg.unit}.`;
    for (const key of Object.keys({ ...reg.messages.ko, ...reg.messages.en })) {
      if (!key.startsWith(prefix))
        throw new Error(`${reg.unit}: message key ${key} must start with ${prefix}`);
      const previous = owner.get(key);
      if (previous && previous !== reg.unit)
        throw new Error(`message key ${key} is used by ${previous} and ${reg.unit}`);
      owner.set(key, reg.unit);
    }
  }
  checkBlockSlots(registrations);
  return registrations;
}

/** U24 (C42, FD review R-03): a block slot filled by two registrations fails the collection. */
function checkBlockSlots(registrations: readonly UnitRegistration[]): void {
  for (const id of BLOCK_SLOT_IDS) {
    const fillers = registrations.filter((r) => r.slots?.[id] !== undefined).map((r) => r.unit);
    if (fillers.length > 1)
      throw new Error(`block slot ${id} is filled by ${fillers.join(' and ')}; only one may`);
  }
}

/**
 * U24 (C42): every item registered for a card-list slot, lower `order` first; items with the
 * same order keep the collection order (registration order, then the order within a unit).
 */
export function slotListItems(
  registrations: readonly UnitRegistration[],
  id: string,
): SlotListItem[] {
  return registrations
    .flatMap((r) => r.slotLists?.[id] ?? [])
    .map((item, index) => ({ item, index }))
    .sort((a, b) => a.item.order - b.item.order || a.index - b.index)
    .map(({ item }) => item);
}

export function loadRegistrations(): UnitRegistration[] {
  return collectRegistrations(import.meta.glob('../u*/register.ts', { eager: true }));
}
