import { renderToString } from 'react-dom/server';
import { App } from './App';
import { en } from './i18n/en';
import { de } from './i18n/de';
import { COPY_MODULES, loadCopy } from './i18n/load';
import { ROUTES, type PageId } from './lib/routes';
import type { Locale } from './lib/site';
import { PAGE_LOADERS, PAGE_MODULES } from './pages/registry';

export { ROUTES, PAGE_MODULES, COPY_MODULES };
export const COPY = { en, de };

export async function render(page: PageId, locale: Locale): Promise<string> {
  const [copy, Page] = await Promise.all([loadCopy(locale), PAGE_LOADERS[page]()]);
  return renderToString(<App page={page} locale={locale} copy={copy} Page={Page} />);
}
