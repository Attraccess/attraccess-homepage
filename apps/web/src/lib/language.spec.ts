import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// The script that runs before first paint. It is inline in index.html, so it is run here with a stubbed browser.
const script = readFileSync(path.resolve(__dirname, '../../index.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)?.[1] as string;
const ORIGIN = 'https://attraccess.org';

interface Visit {
  url: string;
  browser?: string;
  stored?: string;
  from?: string;
  type?: string;
  userAgent?: string;
  blocked?: boolean;
}

class FakeElement {
  dataset = { languageSwitch: 'en' };
  search = '';
  closest(selector: string) {
    return selector === 'a[data-language-switch]' ? this : null;
  }
}

function visit({ url, browser = 'en-US', stored, from = '', type = 'navigate', userAgent = 'Firefox', blocked = false }: Visit) {
  const storage = new Map(stored ? [['language', stored]] : []);
  const listeners: Record<string, ((event: unknown) => void)[]> = {};
  let redirect: string | null = null;
  let shown = url;
  const localStorage = {
    getItem: (key: string) => {
      if (blocked) throw new Error('blocked');
      return storage.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (blocked) throw new Error('blocked');
      storage.set(key, value);
    },
  };
  const location = { href: ORIGIN + url, pathname: new URL(ORIGIN + url).pathname, hash: new URL(ORIGIN + url).hash, replace: (target: string) => (redirect = target) };
  const root = { classList: { add: () => undefined }, dataset: {} };
  const document = {
    documentElement: root,
    referrer: from && (from.startsWith('http') ? from : ORIGIN + from),
    addEventListener: (event: string, listener: (event: unknown) => void) => (listeners[event] ??= []).push(listener),
  };
  const window = { location, history: { replaceState: (_: unknown, __: string, target: string) => (shown = target) }, matchMedia: () => ({ matches: false }) };
  new Function('window', 'document', 'navigator', 'performance', 'localStorage', 'Element', script)(
    window,
    document,
    { userAgent, webdriver: false, language: browser, languages: [browser] },
    { getEntriesByType: () => [{ type }] },
    localStorage,
    FakeElement,
  );
  const click = (event: string, button: number) => {
    const link = new FakeElement();
    listeners[event].forEach((listener) => listener({ target: link, button }));
    return link;
  };
  return { redirect: redirect as string | null, shown, stored: () => storage.get('language'), click };
}

describe('language script in index.html', () => {
  it('opens the stored language, else the one of the browser, and keeps query and hash', () => {
    expect(visit({ url: '/', browser: 'de-DE' }).redirect).toBe('/de/');
    expect(visit({ url: '/contact/?a=1#form', browser: 'de-DE' }).redirect).toBe('/de/contact?a=1#form');
    expect(visit({ url: '/', browser: 'de-DE', stored: 'en' }).redirect).toBeNull();
    expect(visit({ url: '/de/', browser: 'de-DE', stored: 'en' }).redirect).toBe('/');
    expect(visit({ url: '/de/', browser: 'fr-FR' }).redirect).toBe('/');
    expect(visit({ url: '/datenschutz' }).redirect).toBeNull();
  });

  it('never redirects crawlers, Back, Forward, a reload or links between translated pages', () => {
    expect(visit({ url: '/de/', userAgent: 'Googlebot/2.1' }).redirect).toBeNull();
    expect(visit({ url: '/de/', type: 'back_forward' }).redirect).toBeNull();
    expect(visit({ url: '/', type: 'reload', from: '/datenschutz', browser: 'de-DE', blocked: true }).redirect).toBeNull();
    expect(visit({ url: '/de/', from: '/' }).redirect).toBeNull();
    expect(visit({ url: '/de/', from: '/de/contact/' }).redirect).toBeNull();
    expect(visit({ url: '/de/', from: 'https://example.org/de/contact' }).redirect).toBe('/');
  });

  it('returns to the chosen language from pages that exist only once', () => {
    expect(visit({ url: '/de/', from: '/impressum', stored: 'en', browser: 'de-DE' }).redirect).toBe('/');
    expect(visit({ url: '/de/', from: '/datenschutz' }).redirect).toBe('/');
    expect(visit({ url: '/', from: '/de/nope', browser: 'de-DE' }).redirect).toBe('/de/');
  });

  it('honours old ?lang= links over everything else and shows the clean URL', () => {
    const page = visit({ url: '/?lang=de&a=1#faq', stored: 'en', from: '/contact' });
    expect([page.redirect, page.shown, page.stored()]).toEqual(['/de/?a=1#faq', '/?a=1#faq', 'de']);
    expect(visit({ url: '/de/?lang=de', blocked: true }).redirect).toBeNull();
    expect(visit({ url: '/?lang=fr', browser: 'en-US' }).shown).toBe('/?lang=fr');
  });

  it('remembers the choice on a click or middle click, not on a right-click', () => {
    for (const [event, button, stored] of [['click', 0, 'en'], ['auxclick', 1, 'en'], ['auxclick', 2, undefined]] as const) {
      const page = visit({ url: '/', from: '/de/' });
      expect(page.click(event, button).search).toBe('');
      expect(page.stored()).toBe(stored);
    }
  });

  it('lets the link carry the choice when storage is blocked, or when a new tab could not trust the page', () => {
    expect(visit({ url: '/impressum' }).click('pointerdown', 2).search).toBe('?lang=en');
    expect(visit({ url: '/de/contact/', from: '/de/' }).click('pointerdown', 2).search).toBe('');
    expect(visit({ url: '/datenschutz', blocked: true }).click('click', 0).search).toBe('?lang=en');
  });
});
