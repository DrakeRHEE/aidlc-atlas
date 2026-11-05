// Render helpers for the VisualKit part tests: the app's message catalog (shell + units) in
// Korean or English, as the parts read it through useT(); Cloudscape's own texts follow.
import { I18nProvider } from '@cloudscape-design/components/i18n';
import enMessages from '@cloudscape-design/components/i18n/messages/all.en';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { buildCatalog, CatalogContext } from '../../../src/web/app-shell/messages.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';

export function renderIn(ui: ReactElement, lang: 'ko' | 'en' = 'ko') {
  const catalog = buildCatalog(loadRegistrations(), lang);
  return render(
    <I18nProvider locale={lang} messages={[koMessages, enMessages]}>
      <CatalogContext.Provider value={catalog}>{ui}</CatalogContext.Provider>
    </I18nProvider>,
  );
}

const VAR_REF = /^var\(--atlas-[A-Za-z0-9-]+\)$/;

/**
 * Every style attribute declaration under the element that is not a var(--atlas-…) reference
 * (security-design.md 1: parts put only variable references in the style prop).
 */
export function nonVarStyles(root: Element): string[] {
  const out: string[] = [];
  for (const el of [root, ...root.querySelectorAll('[style]')]) {
    const style = el.getAttribute('style');
    if (!style) continue;
    for (const declaration of style
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)) {
      const value = declaration.slice(declaration.indexOf(':') + 1).trim();
      if (!VAR_REF.test(value)) out.push(declaration);
    }
  }
  return out;
}

/** Number of style declarations under the element (to show the check saw something). */
export function styleCount(root: Element): number {
  return [...root.querySelectorAll('[style]')].reduce(
    (n, el) => n + (el.getAttribute('style') ?? '').split(';').filter((d) => d.trim()).length,
    0,
  );
}

export const MARKUP = '<img src=x onerror=alert(1)>';
