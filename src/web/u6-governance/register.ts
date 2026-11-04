// U6 registration (C13): the plugin screen ('/plugins', menu "플러그인"), the document screen
// ('/documents', menu "사내 문서"), the u6.* messages and the four slots U6 fills (BR51.1):
// project.summary.pluginsEnabled, project.summary.versions, intent.detail.version and
// intent.detail.documents.
import type { UnitRegistration } from '../app-shell/registry.ts';
import { DocumentsPage } from './DocumentsPage.tsx';
import { U6_MESSAGES } from './messages.ts';
import { DOCUMENTS_PATH, PLUGINS_PATH } from './paths.ts';
import { PluginsPage } from './PluginsPage.tsx';
import {
  IntentDocuments,
  IntentVersion,
  ProjectPlugins,
  ProjectVersions,
} from './slots/GovernanceSlots.tsx';

const registration: UnitRegistration = {
  unit: 'u6-governance',
  routes: [
    { path: PLUGINS_PATH, component: PluginsPage },
    { path: DOCUMENTS_PATH, component: DocumentsPage },
  ],
  menu: [
    { textKey: 'u6.menu.plugins', href: PLUGINS_PATH, order: 37 },
    { textKey: 'u6.menu.documents', href: DOCUMENTS_PATH, order: 38 },
  ],
  messages: U6_MESSAGES,
  slots: {
    'project.summary.pluginsEnabled': ProjectPlugins,
    'project.summary.versions': ProjectVersions,
    'intent.detail.version': IntentVersion,
    'intent.detail.documents': IntentDocuments,
  },
};

export default registration;
