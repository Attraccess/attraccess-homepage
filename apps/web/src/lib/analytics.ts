/**
 * Umami analytics on our self-hosted instance. Everything is a no-op unless VITE_UMAMI_HOST and
 * VITE_UMAMI_WEBSITE_ID are set at build time, and in dev builds. Prerendering happens in Node, so the
 * crawl never counts as a visit.
 *
 * Two tiers, both described in the privacy policy:
 * - Section 4, no consent needed: cookie-free page views, the events in `TrackedEvent`, Web Vitals and
 *   JavaScript errors. Nothing is stored on the device. Every event name and property here must be
 *   covered by section 4 – update the policy before adding more.
 * - Section 4a, opt-in only: Umami's recorder (session replays and click/scroll heatmaps) is loaded
 *   after the visitor allows it in the consent banner (lib/consent.ts).
 *
 * Do Not Track and Global Privacy Control switch off both tiers.
 */
import { getConsent, subscribeConsent } from './consent';
import { resolveRoute, type PageId } from './routes';

type UmamiProps = Record<string, string | number | boolean>;

export type TrackedEvent =
  // Clicks, classified by where the link goes (see `classifyClick`).
  | 'cta-contact'
  | 'cta-docs'
  | 'cta-github'
  | 'nav-click'
  | 'outbound-click'
  | 'email-click'
  | 'button-click'
  // Reading and watching.
  | 'scroll-depth'
  | 'section-view'
  | 'film-progress'
  // Forms: only that a form was started, abandoned (with the last field's name) or sent – never values.
  | 'form-start'
  | 'form-abandon'
  | 'contact-submit'
  | 'newsletter-subscribe'
  // Other.
  | 'not-found'
  | 'replay-consent';

declare global {
  interface Window {
    umami?: {
      track: (name: string | ((props: UmamiProps) => UmamiProps), data?: UmamiProps) => void;
      identify: (data: UmamiProps) => void;
    };
  }
}

const HOST = import.meta.env.VITE_UMAMI_HOST;
const WEBSITE_ID = import.meta.env.VITE_UMAMI_WEBSITE_ID;
const SCRIPT = import.meta.env.VITE_UMAMI_SCRIPT ?? 'script.js';
const RECORDER = import.meta.env.VITE_UMAMI_RECORDER ?? 'recorder.js';
// Accepts "umami.example.org", "https://umami.example.org" or a sub-path like "example.org/umami".
const BASE = `https://${(HOST ?? '').replace(/^https?:\/\//, '').replace(/\/+$/, '')}/`;

// Public domains of the site. PR previews (pr-<N>.homepage…) and local builds are never tracked.
const PRODUCTION_HOSTS = ['attraccess.com', 'attraccess.org', 'attraccess.de', 'attraccess.eu'];

/** True where tracking may run at all: a production build on a public domain, with Umami configured. */
export function analyticsEnabled(): boolean {
  return (
    Boolean(HOST && WEBSITE_ID) &&
    import.meta.env.PROD &&
    typeof window !== 'undefined' &&
    PRODUCTION_HOSTS.includes(location.hostname.replace(/^www\./, ''))
  );
}

/** Do Not Track or Global Privacy Control: no tracking, no replay, no consent banner. */
export function privacySignal(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (insideUmami()) return true;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  const win = window as Window & { doNotTrack?: string };
  return nav.globalPrivacyControl === true || [nav.doNotTrack, nav.msDoNotTrack, win.doNotTrack].some((v) => v === '1' || v === 'yes');
}

/** Umami's heatmap view shows the live page in a frame named "umami.disabled": no tracking, no banner there. */
function insideUmami(): boolean {
  return window.name === 'umami.disabled' && window.top !== window;
}

function active(): boolean {
  return analyticsEnabled() && !privacySignal() && !insideUmami();
}

// Events fired before the tracker has loaded wait here instead of being lost.
const queue: [TrackedEvent, UmamiProps | undefined][] = [];

export function trackEvent(name: TrackedEvent, data?: UmamiProps): void {
  if (!active()) return;
  if (window.umami) window.umami.track(name, data);
  else if (queue.length < 50) queue.push([name, data]);
}

/**
 * For events sent while the page unloads (form posts, closing the tab). The tracker's fetch carries
 * custom headers, so it needs a CORS preflight, which browsers drop during unload. A beacon with a
 * text/plain body is a simple request; Umami parses the body as JSON either way. The session is the
 * same, as Umami derives it from the request itself.
 */
export function beaconEvent(name: TrackedEvent, data?: UmamiProps): void {
  if (!active() || !navigator.sendBeacon) return;
  const payload = {
    website: WEBSITE_ID,
    hostname: location.hostname,
    screen: `${screen.width}x${screen.height}`,
    language: navigator.language,
    title: document.title,
    url: location.href,
    referrer: document.referrer,
    name,
    data,
  };
  navigator.sendBeacon(`${BASE}api/send`, new Blob([JSON.stringify({ type: 'event', payload })], { type: 'text/plain' }));
}

function loadScript(src: string, attributes: Record<string, string>, onload?: () => void) {
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  Object.entries(attributes).forEach(([key, value]) => script.setAttribute(`data-${key}`, value));
  if (onload) script.addEventListener('load', onload, { once: true });
  document.head.appendChild(script);
}

let recorderLoaded = false;

function loadRecorder() {
  if (recorderLoaded || getConsent() !== 'granted') return;
  recorderLoaded = true;
  // Text and input masking and the sampling rate are set per website on the Umami instance.
  loadScript(`${BASE}${RECORDER}`, { 'website-id': WEBSITE_ID! });
}

/** Loads the tracker; it records the current page view itself once loaded. */
export function initAnalytics(context: { page: PageId; locale: string }): void {
  if (!active() || window.umami) return;
  loadScript(
    `${BASE}${SCRIPT}`,
    {
      'website-id': WEBSITE_ID!,
      // Umami ignores Do Not Track unless asked to – the privacy policy promises we honour it.
      'do-not-track': 'true',
      // Web Vitals (LCP, INP, CLS, FCP, TTFB) and uncaught JavaScript errors.
      performance: 'true',
      errors: 'true',
      environment: 'production',
      // The tracker's own guard, in case the script is ever loaded elsewhere.
      domains: PRODUCTION_HOSTS.join(','),
    },
    () => {
      identify(context.locale);
      queue.splice(0).forEach(([name, data]) => window.umami?.track(name, data));
      loadRecorder();
    },
  );

  if (context.page === 'notFound') trackEvent('not-found', { path: location.pathname });
  trackClicks();
  trackScrollDepth();
  trackSections();
  trackForms();
  // Consent given later in this visit starts the recorder at once. A withdrawal reloads the page (see
  // ConsentBanner), because the recorder cannot be stopped once it runs.
  subscribeConsent(() => {
    if (window.umami) loadRecorder();
  });
}

/** Coarse, non-identifying session properties for segments and cohorts. */
function identify(locale: string) {
  const width = window.innerWidth;
  window.umami?.identify({
    locale,
    theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
    viewport: width < 640 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop',
    'reduced-motion': matchMedia('(prefers-reduced-motion: reduce)').matches,
    'replay-consent': getConsent() ?? 'unset',
  });
}

/* ------------------------------------------------------------------------------------------------ */

/** Where on the page an element sits: `data-analytics-area`, the enclosing section id, or nav/footer. */
function areaOf(element: Element): string {
  const marked = element.closest<HTMLElement>('[data-analytics-area]');
  if (marked) return marked.dataset.analyticsArea!;
  const landmark = element.closest('section[id], nav, header, footer, aside, form, [role="dialog"]');
  if (!landmark) return 'main';
  return landmark.id || landmark.tagName.toLowerCase();
}

function labelOf(element: HTMLElement): string {
  const text = element.dataset.analyticsLabel ?? element.getAttribute('aria-label') ?? element.textContent ?? '';
  return text.replace(/\s+/g, ' ').trim().slice(0, 80) || '(no label)';
}

function classifyClick(element: HTMLElement): [TrackedEvent, UmamiProps] | null {
  const label = labelOf(element);
  const area = areaOf(element);
  if (element instanceof HTMLButtonElement) {
    // Submit buttons are counted by their form's own event.
    if (element.type === 'submit') return null;
    return ['button-click', { label, area }];
  }
  if (!(element instanceof HTMLAnchorElement) || !element.href) return null;
  const url = new URL(element.href, location.href);
  if (url.protocol === 'mailto:') return ['email-click', { area }];
  if (url.protocol === 'tel:') return ['email-click', { area, kind: 'phone' }];
  if (url.host !== location.host) {
    const target = `${url.host}${url.pathname}`.replace(/\/$/, '').slice(0, 120);
    if (url.host === 'docs.attraccess.com') return ['cta-docs', { label, area }];
    if (url.host === 'github.com' && url.pathname.toLowerCase().startsWith('/attraccess')) return ['cta-github', { label, area, target }];
    return ['outbound-click', { label, area, target }];
  }
  const path = url.pathname.replace(/\/$/, '') || '/';
  if (resolveRoute(url.pathname).route.id === 'contact') return ['cta-contact', { label, area, from: location.pathname }];
  const target = url.hash && path === (location.pathname.replace(/\/$/, '') || '/') ? url.hash : `${path}${url.hash}`;
  return ['nav-click', { label, area, target }];
}

/** A plain click on a link that replaces this page (not a new tab, an in-page anchor or mailto:). */
function leavesPage(element: HTMLElement, event: MouseEvent): boolean {
  if (!(element instanceof HTMLAnchorElement) || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return false;
  if (element.target && element.target !== '_self') return false;
  const url = new URL(element.href, location.href);
  if (!url.protocol.startsWith('http')) return false;
  return !(url.origin === location.origin && url.pathname === location.pathname && url.hash);
}

function trackClicks() {
  document.addEventListener(
    'click',
    (event) => {
      const element = (event.target as Element | null)?.closest<HTMLElement>('a[href], button');
      if (!element || element.closest('[data-analytics-ignore]')) return;
      const result = classifyClick(element);
      if (result) trackEvent(...result);
      // While the page is still alive: requests sent from pagehide often don't make it.
      if (leavesPage(element, event)) reportAbandonedForms(trackEvent);
    },
    { capture: true },
  );
}

function trackScrollDepth() {
  const marks = [25, 50, 75, 90, 100];
  let next = 0;
  let pending = false;
  const check = () => {
    pending = false;
    const doc = document.documentElement;
    const scrollable = doc.scrollHeight - window.innerHeight;
    // Pages that fit the screen are fully read by definition; they don't count as scrolling.
    if (scrollable < 200) return;
    const percent = ((window.scrollY + window.innerHeight) / doc.scrollHeight) * 100;
    while (next < marks.length && percent >= marks[next] - 0.5) {
      trackEvent('scroll-depth', { depth: marks[next] });
      next += 1;
    }
    if (next >= marks.length) window.removeEventListener('scroll', onScroll);
  };
  const onScroll = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(check);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

/**
 * A section counts as seen once 40 % of it (or of the screen, for tall ones) stayed visible for a
 * second – scrolling past, or the browser restoring the scroll position, doesn't count.
 */
function trackSections() {
  const timers = new Map<Element, number>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const visibleShare = entry.intersectionRect.height / Math.min(entry.boundingClientRect.height, window.innerHeight);
        const visible = entry.isIntersecting && visibleShare >= 0.4;
        const timer = timers.get(entry.target);
        if (visible && timer === undefined) {
          timers.set(
            entry.target,
            window.setTimeout(() => {
              observer.unobserve(entry.target);
              trackEvent('section-view', { section: (entry.target as HTMLElement).id });
            }, 1000),
          );
        } else if (!visible && timer !== undefined) {
          clearTimeout(timer);
          timers.delete(entry.target);
        }
      }
    },
    { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] },
  );
  document.querySelectorAll('main section[id]').forEach((section) => observer.observe(section));
}

// Forms marked with `data-analytics-form`: started, abandoned (last field touched) – never their values.
const forms = new Map<string, { field: string; done: boolean }>();

function reportAbandonedForms(send: typeof trackEvent) {
  for (const [form, { field, done }] of forms) if (!done) send('form-abandon', { form, field });
  forms.clear();
}

function trackForms() {
  const state = forms;
  document.addEventListener('focusin', (event) => {
    const field = event.target as HTMLInputElement | null;
    const form = field?.closest<HTMLFormElement>('form[data-analytics-form]');
    if (!form || !field?.name) return;
    const name = form.dataset.analyticsForm!;
    if (!state.has(name)) {
      state.set(name, { field: field.name, done: false });
      trackEvent('form-start', { form: name });
    } else state.get(name)!.field = field.name;
  });
  document.addEventListener('submit', (event) => {
    const name = (event.target as HTMLElement).closest<HTMLFormElement>('form[data-analytics-form]')?.dataset.analyticsForm;
    const entry = name && state.get(name);
    if (entry) entry.done = true;
  });
  // Closing the tab or typing a new address: a beacon is the best remaining chance.
  window.addEventListener('pagehide', () => reportAbandonedForms(beaconEvent));
}
