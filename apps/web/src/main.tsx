import { StrictMode, startTransition } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { loadCopy } from './i18n/load';
import { PAGE_LOADERS } from './pages/registry';
import { initAnalytics } from './lib/analytics';
import { resolveRoute, type PageId } from './lib/routes';
import type { Locale } from './lib/site';
import './styles.css';

const container = document.getElementById('root') as HTMLElement;

// Prerendered pages say which page they contain (the web server may serve index.html or 404.html for
// unknown paths); the dev server renders from the URL instead.
const prerendered = container.dataset.page as PageId | undefined;
const resolved = resolveRoute(window.location.pathname);
const { route } = resolved;
// The prerendered locale wins over the URL: the 404 page is English even when served under /de/.
const locale = (container.dataset.locale as Locale | undefined) ?? resolved.locale;
// Prerendered pages already carry the right lang; the dev server's template doesn't, and hyphenation depends on it.
document.documentElement.lang = route.contentLocale ?? locale;
const page = prerendered ?? route.id;
// The page's chunk and its language are preloaded by <link rel="modulepreload"> in the prerendered HTML.
const [copy, Page] = await Promise.all([loadCopy(locale), PAGE_LOADERS[page]()]);
const app = (
  <StrictMode>
    <App page={page} locale={locale} copy={copy} Page={Page} />
  </StrictMode>
);

// As a transition, hydration yields to the browser every few milliseconds instead of blocking the main
// thread in one long task; the prerendered HTML is already visible meanwhile.
if (prerendered) startTransition(() => void hydrateRoot(container, app));
else createRoot(container).render(app);

initAnalytics({ page, locale });
