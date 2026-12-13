#!/usr/bin/env node
// Checks the built site (run `pnpm build` first) for what search engines need:
//   - every indexable page: self-canonical, reciprocal hreflang, unique title and description, one <h1>,
//     sitemap entry with the route's own date, valid JSON-LD, linked from another page
//   - FAQ answers are in the HTML, and no internal link carries ?lang=
//   - every tracked query in seo/queries.json has exactly one page that covers it
//
//   pnpm check:seo
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// Plain data modules; Node strips their types (22.18 or newer).
import { de } from '../src/i18n/de.ts';
import { en } from '../src/i18n/en.ts';
import { ROUTES } from '../src/lib/routes.ts';
import { missingTerms, pageText, readHead } from './lib/seo.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const SITE = (process.env.SITE_URL ?? 'https://attraccess.org').replace(/\/+$/, '');
const COPY = { en, de };
const queries = JSON.parse(readFileSync(path.join(root, 'seo', 'queries.json'), 'utf8'));

/** Legal pages exist once, under the same path in both languages. */
const localesOf = (route) => (route.paths.en === route.paths.de ? [route.contentLocale ?? 'en'] : ['en', 'de']);

const problems = [];
const pages = new Map();
for (const route of ROUTES) {
  for (const locale of localesOf(route)) {
    const url = route.paths[locale];
    const file = [path.join(dist, url, 'index.html'), path.join(dist, `${url}.html`)].find(existsSync);
    if (!file) problems.push(`${url}: not built`);
    else pages.set(`${route.id}:${locale}`, { route, locale, url, html: readFileSync(file, 'utf8') });
  }
}

const sitemap = new Map(
  [...readFileSync(path.join(dist, 'sitemap.xml'), 'utf8').matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, entry]) => [
    entry.match(/<loc>([^<]+)/)[1],
    entry.match(/<lastmod>([^<]+)/)?.[1],
  ]),
);

/** Paths linked from the site's own pages; the canonical form has no trailing slash except on the two homes. */
const linked = new Map();
for (const page of pages.values()) {
  for (const [, href] of page.html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
    if (/[?&]lang=/.test(href)) problems.push(`${page.url}: internal link with ?lang= (${href})`);
    const target = href.split('#')[0];
    if (target.startsWith('/') && target !== page.url) linked.set(target, (linked.get(target) ?? new Set()).add(page.url));
  }
}

const seen = { title: new Map(), description: new Map(), h1: new Map() };
for (const page of pages.values()) {
  const { route, locale, url, html } = page;
  const fail = (message) => problems.push(`${url}: ${message}`);
  page.head = readHead(html);
  page.text = pageText(html);
  if (/style="[^"]*opacity:0;/.test(html) && !/<noscript>\s*<style>[^<]*opacity:0;/.test(html)) fail('hides text until JavaScript runs');
  if (!route.indexable) {
    if (!/noindex/.test(page.head.robots)) fail('is not indexable but has no noindex');
    if (sitemap.has(SITE + url)) fail('is not indexable but in the sitemap');
    continue;
  }
  if (/noindex/.test(page.head.robots)) fail('is indexable but has noindex');
  if (page.head.canonical !== SITE + url) fail(`canonical is ${page.head.canonical}`);
  if (page.head.h1.length !== 1) fail(`has ${page.head.h1.length} <h1>`);
  if (!linked.has(url)) fail('no other page links to it');
  if (sitemap.get(SITE + url) !== route.updated) fail(`sitemap date is ${sitemap.get(SITE + url)}, expected ${route.updated}`);
  for (const [kind, value] of [['title', page.head.title], ['description', page.head.description], ['h1', page.head.h1[0]]]) {
    if (!value) fail(`has no ${kind}`);
    else if (seen[kind].has(value)) fail(`shares its ${kind} with ${seen[kind].get(value)}`);
    else seen[kind].set(value, url);
  }

  const expected = { en: route.paths.en, de: route.paths.de, 'x-default': route.paths.en };
  const actual = JSON.stringify(Object.entries(page.head.alternates).sort());
  if (actual !== JSON.stringify(Object.entries(expected).map(([lang, p]) => [lang, SITE + p]).sort())) fail(`hreflang is ${actual}`);

  for (const block of page.head.jsonLd) {
    try {
      const graph = JSON.parse(block)['@graph'] ?? [];
      for (const question of graph.filter((node) => node['@type'] === 'FAQPage').flatMap((node) => node.mainEntity)) {
        if (!page.text.includes(pageText(`<p>${question.acceptedAnswer.text}</p>`))) fail(`FAQ answer is not in the HTML: ${question.name}`);
      }
    } catch (error) {
      fail(`JSON-LD: ${error.message}`);
    }
  }
  const faq = route.id === 'home' ? COPY[locale].faq.items : (COPY[locale].useCases.pages[route.id]?.faq.items ?? []);
  for (const { a } of faq) {
    if (!page.text.includes(a.replace(/\s+/g, ' '))) fail(`FAQ answer is not in the HTML: ${a.slice(0, 60)}…`);
  }
}

const tracked = new Set();
for (const { query, locales, page: id, terms } of queries) {
  if (tracked.has(query)) problems.push(`query "${query}" is listed twice`);
  tracked.add(query);
  for (const locale of locales) {
    const page = pages.get(`${id}:${locale}`);
    if (!page?.route.indexable) problems.push(`query "${query}": page ${id} (${locale}) is missing or not indexable`);
    else {
      // Only <main>: the menu and the footer name every page's topic on every page.
      const heading = `${page.head.title} ${page.head.h1.join(' ')}`;
      const main = pageText(page.html.match(/<main\b[\s\S]*<\/main>/)?.[0] ?? '');
      const missing = missingTerms(terms, `${heading} ${main}`);
      if (missingTerms(terms, heading).length === terms.length) problems.push(`query "${query}": neither title nor <h1> of ${page.url} says any of its terms`);
      if (missing.length > 0) problems.push(`query "${query}": ${page.url} never says ${missing.map((t) => `"${t}"`).join(', ')}`);
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s)`);
  process.exit(1);
}
console.info(`${sitemap.size} indexable pages and ${queries.length} tracked queries are fine`);
