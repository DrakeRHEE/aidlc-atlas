// Export failure notices (BR63.1 violation, NFR6.67, NFR6.71): a small store the summary tab
// writes and the shell reads through the registration's `useNotices` hook, so a failed export
// shows as an error notice in the shell's Flashbar (the screen reader alert region).
import { useSyncExternalStore } from 'react';
import type { ShellNotice } from '../app-shell/registry.ts';
import { useT } from '../app-shell/messages.ts';

interface ExportNotice {
  readonly id: number;
  readonly messageKey: string;
}

let notices: readonly ExportNotice[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = (): void => {
  for (const listener of listeners) listener();
};

export function pushExportNotice(messageKey: string): void {
  notices = [...notices, { id: nextId++, messageKey }];
  emit();
}

export function dismissExportNotice(id: number): void {
  notices = notices.filter((n) => n.id !== id);
  emit();
}

/** Drops every notice (tests). */
export function clearExportNotices(): void {
  notices = [];
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useExportNotices(): readonly ShellNotice[] {
  const t = useT();
  const current = useSyncExternalStore(
    subscribe,
    () => notices,
    () => notices,
  );
  return current.map((n) => ({
    id: `u8-export-${n.id}`,
    type: 'error',
    dismissible: true,
    dismissLabel: t('u1.shell.error.dismiss'),
    onDismiss: () => dismissExportNotice(n.id),
    content: <span data-testid="u8-export-error">{t(n.messageKey)}</span>,
  }));
}
