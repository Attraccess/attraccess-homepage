// Every page of the site. Prerendering, the sitemap, the language switch and the browser-language
// redirect in index.html are all driven by this list. README.md ("Pages") has the other steps for a new page.
import type { Locale } from './site';

export type UseCaseId = 'kritis' | 'industry' | 'research' | 'makerspace' | 'workshop';
export type PageId = 'home' | UseCaseId | 'guide' | 'contact' | 'credits' | 'privacy' | 'terms' | 'imprint' | 'notFound';

/** Use-case pages in the order the home page, nav and footer list them. */
export const USE_CASE_IDS: UseCaseId[] = ['kritis', 'industry', 'research', 'makerspace', 'workshop'];

export interface PageRoute {
  id: PageId;
  /** Path per language. Legal pages only exist in German, so both languages point at the same path. */
  paths: Record<Locale, string>;
  /** Language the page content is written in when it isn't translated. */
  contentLocale?: Locale;
  indexable: boolean;
  /**
   * Day the page's content last changed in a way readers would notice (YYYY-MM-DD). Becomes the sitemap's
   * `lastmod`, which Google only trusts when it is accurate: update it with the copy, not with every deploy.
   */
  updated?: string;
}

export const ROUTES: PageRoute[] = [
  { id: 'home', paths: { en: '/', de: '/de/' }, indexable: true, updated: '2026-12-13' },
  { id: 'kritis', paths: { en: '/use-cases/critical-infrastructure', de: '/de/einsatzbereiche/kritis' }, indexable: true, updated: '2026-12-13' },
  { id: 'industry', paths: { en: '/use-cases/manufacturing', de: '/de/einsatzbereiche/produktion' }, indexable: true, updated: '2026-12-13' },
  { id: 'research', paths: { en: '/use-cases/labs-and-universities', de: '/de/einsatzbereiche/labore-und-hochschulen' }, indexable: true, updated: '2026-12-13' },
  { id: 'makerspace', paths: { en: '/use-cases/makerspaces', de: '/de/einsatzbereiche/makerspaces' }, indexable: true, updated: '2026-12-13' },
  { id: 'workshop', paths: { en: '/use-cases/small-workshops', de: '/de/einsatzbereiche/werkstaetten' }, indexable: true, updated: '2026-12-13' },
  { id: 'guide', paths: { en: '/guides/machine-training-records', de: '/de/ratgeber/maschinenunterweisung-dokumentieren' }, indexable: true, updated: '2026-12-13' },
  { id: 'contact', paths: { en: '/contact', de: '/de/contact' }, indexable: true, updated: '2026-12-06' },
  { id: 'credits', paths: { en: '/credits', de: '/de/credits' }, indexable: false },
  { id: 'privacy', paths: { en: '/datenschutz', de: '/datenschutz' }, contentLocale: 'de', indexable: false },
  { id: 'terms', paths: { en: '/agb', de: '/agb' }, contentLocale: 'de', indexable: false },
  { id: 'imprint', paths: { en: '/impressum', de: '/impressum' }, contentLocale: 'de', indexable: false },
  { id: 'notFound', paths: { en: '/404', de: '/404' }, indexable: false },
];

/** Normalises `/contact/`, `/de` and `/de/index.html` to the canonical paths used in ROUTES. */
export function normalizePath(pathname: string): string {
  let path = pathname.replace(/index\.html$/, '');
  if (path === '/de') return '/de/';
  if (path.length > 1 && path.endsWith('/') && path !== '/de/') path = path.slice(0, -1);
  return path || '/';
}

export interface ResolvedRoute {
  route: PageRoute;
  locale: Locale;
}

export function resolveRoute(pathname: string): ResolvedRoute {
  const path = normalizePath(pathname);
  for (const route of ROUTES) {
    if (route.paths.en === route.paths.de && route.paths.en === path) return { route, locale: route.contentLocale ?? 'en' };
    if (route.paths.de === path) return { route, locale: 'de' };
    if (route.paths.en === path) return { route, locale: 'en' };
  }
  return { route: ROUTES.find((r) => r.id === 'notFound') as PageRoute, locale: path.startsWith('/de/') ? 'de' : 'en' };
}

export function routeFor(id: PageId): PageRoute {
  return ROUTES.find((route) => route.id === id) as PageRoute;
}

export function pathFor(id: PageId, locale: Locale): string {
  return routeFor(id).paths[locale];
}

/**
 * The same page in the other language, as its clean canonical URL: Google indexed the `?lang=` links used
 * before instead of the canonical pages. The script in index.html remembers the choice when the link is
 * clicked, so it works before React has hydrated.
 */
export function languageSwitchHref(id: PageId, target: Locale): string {
  const route = routeFor(id);
  return route.paths.en === route.paths.de ? pathFor('home', target) : route.paths[target];
}
