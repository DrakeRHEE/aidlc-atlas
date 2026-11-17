// U35 requests of the settings briefing part (C53 GET and PUT /api/v1/briefings/settings). The PUT
// goes through apiSend, which sends this app's Origin; a 400 comes back as an ApiClientError with
// details.fields[] (field names and reasons only).
import type {
  BriefingSettingsUpdate,
  BriefingSettingsView,
} from '../../../shared/contracts/index.ts';
import { ApiClientError, apiGet, apiSend } from '../../api/client.ts';

export const BRIEFING_SETTINGS_API = '/briefings/settings';

export const fetchBriefingSettings = (): Promise<BriefingSettingsView> =>
  apiGet<BriefingSettingsView>(BRIEFING_SETTINGS_API).then((res) => res.data);

export async function saveBriefingSettings(
  update: BriefingSettingsUpdate,
): Promise<BriefingSettingsView> {
  const res = await apiSend<BriefingSettingsView>('PUT', BRIEFING_SETTINGS_API, update);
  if (res === null) throw new ApiClientError('INTERNAL', null, null);
  return res.data;
}
