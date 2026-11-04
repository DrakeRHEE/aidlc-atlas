// C3 requests used by the U2 screens.
import type { RegisterSourceRequest, Settings, Source } from '../../shared/contracts/index.ts';
import { apiGet, apiSend } from '../api/client.ts';

/** GET /settings data: Settings plus the recovered section names (BR6.4). */
export interface SettingsView extends Settings {
  readonly recoveredSections: readonly string[];
}

const enc = encodeURIComponent;

export const fetchSettings = () => apiGet<SettingsView>('/settings');
export const saveSettings = (change: Partial<Settings>) =>
  apiSend<SettingsView>('PUT', '/settings', change);
export const fetchSources = () => apiGet<Source[]>('/sources');
export const addSource = (request: RegisterSourceRequest) =>
  apiSend<Source>('POST', '/sources', request);
export const removeSource = (sourceId: string) =>
  apiSend<null>('DELETE', `/sources/${enc(sourceId)}`);
export const requestReload = () => apiSend<{ accepted: boolean }>('POST', '/reload');
