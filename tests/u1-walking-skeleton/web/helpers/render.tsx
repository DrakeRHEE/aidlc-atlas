// Render helpers with the same providers the app uses.
import { I18nProvider } from '@cloudscape-design/components/i18n';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { App } from '../../../../src/web/app-shell/App.tsx';
import { buildCatalog, CatalogContext } from '../../../../src/web/app-shell/messages.ts';
import { loadRegistrations } from '../../../../src/web/app-shell/registry.ts';

/** U3 made the dashboard the first screen; the explorer these tests use is at /explore. */
export function renderApp(url = '/explore') {
  window.history.pushState(null, '', url);
  return render(<App registrations={loadRegistrations()} />);
}

/** Renders a single component with the Korean catalog. */
export function renderWithCatalog(ui: ReactElement) {
  const catalog = buildCatalog(loadRegistrations(), 'ko');
  return render(
    <I18nProvider locale="ko" messages={[koMessages]}>
      <CatalogContext.Provider value={catalog}>{ui}</CatalogContext.Provider>
    </I18nProvider>,
  );
}
