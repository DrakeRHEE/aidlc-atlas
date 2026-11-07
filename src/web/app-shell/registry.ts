// C13 registrations: every unit folder src/web/u<n>-*/ holds one register.ts whose default
// export describes its routes, menu items and messages. The shell gathers them without
// knowing unit names, so adding a unit never changes shell files.
import type { FlashbarProps } from '@cloudscape-design/components/flashbar';
import type { ComponentType, ReactNode } from 'react';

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
}

/** A slot filler; table-column slots may name their header's message key. */
export type SlotComponent = ComponentType<SlotProps> & { readonly headerKey?: string };

/** A notice for the shell's Flashbar (the screen reader alert region, NFR7.4). */
export type ShellNotice = FlashbarProps.MessageDefinition;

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
   * A hook returning this unit's shell notices. Registrations are fixed for the app's life,
   * so the shell calls every unit's hook in the same order on each render.
   */
  readonly useNotices?: () => readonly ShellNotice[];
  /**
   * U3 (C13 number-slots): components a unit puts into U3's number slots, by slot id
   * (e.g. 'dashboard.card.cost'). A slot nobody fills is not shown (BR24.2).
   */
  readonly slots?: Readonly<Record<string, SlotComponent>>;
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
  return registrations;
}

export function loadRegistrations(): UnitRegistration[] {
  return collectRegistrations(import.meta.glob('../u*/register.ts', { eager: true }));
}
