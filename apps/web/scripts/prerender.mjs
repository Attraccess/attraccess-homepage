#!/usr/bin/env node
// Turns the client build into static, crawlable HTML for every route in src/lib/routes.ts, plus
// sitemap.xml and robots.txt. Runs after `vite build` and `vite build --ssr src/entry-server.tsx`.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssrDir = path.join(root, 'dist-ssr');
const SITE = (process.env.SITE_URL ?? 'https://attraccess.com').replace(/\/+$/, '');

const { render, COPY, ROUTES, PAGE_MODULES, COPY_MODULES } = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href);
// The stylesheet (~25 KB compressed) is inlined into every page: a separate render-blocking request
// costs phones a full round trip before the first paint. Its url()s are absolute, so they still resolve.
const stylesheet = /<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/;
const template = readFileSync(path.join(dist, 'index.html'), 'utf8').replace(stylesheet, (_, href) => {
  const css = readFileSync(path.join(dist, href), 'utf8');
  if (/url\((?!\/|data:|['"]?(?:\/|data:))/.test(css)) throw new Error(`${href} has relative url()s; inlining would break them`);
  return `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`;
});
if (!template.includes('<style>')) throw new Error('index.html has no stylesheet link to inline');
const escape = (value) => String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function titleFor(id, copy) {
  const useCase = copy.useCases.pages[id];
  if (useCase) return { title: useCase.metaTitle, description: useCase.metaDescription };
  switch (id) {
    case 'home':
      return { title: copy.meta.title, description: copy.meta.description };
    case 'guide':
      return { title: copy.guide.metaTitle, description: copy.guide.metaDescription };
    case 'contact':
      return { title: copy.contact.metaTitle, description: copy.contact.metaDescription };
    case 'credits':
      return { title: copy.credits.metaTitle, description: copy.credits.metaDescription };
    case 'privacy':
      return { title: 'Datenschutzerklärung – Attraccess', description: 'Informationen zur Verarbeitung personenbezogener Daten auf attraccess.com.' };
    case 'terms':
      return { title: 'AGB – Attraccess', description: 'Allgemeine Geschäftsbedingungen für Attraccess.' };
    case 'imprint':
      return { title: 'Impressum – Attraccess', description: 'Impressum von attraccess.com.' };
    case 'notFound':
      return { title: `404 – ${copy.notFound.title}`, description: copy.notFound.lead };
    default:
      // A new page without a title here would otherwise ship with the 404 title.
      throw new Error(`No title for page "${id}" in scripts/prerender.mjs`);
  }
}

// One JSON-LD graph per page. Organization and WebSite give Google the site name and logo; the
// SoftwareApplication carries no rating, so it describes the product but earns no rich result (and
// must never get an invented one). Only state what the page itself says.
const ORG_ID = `${SITE}/#organization`;
const WEBSITE_ID = `${SITE}/#website`;
const SOFTWARE_ID = `${SITE}/#software`;

function structuredData(route, locale, url, title, description) {
  const copy = COPY[locale];
  const home = `${SITE}${ROUTES.find((r) => r.id === 'home').paths[locale]}`;
  const breadcrumbName = route.id === 'guide' ? copy.guide.cardTitle : copy.useCases.pages[route.id]?.card.title;
  const graph = [
    {
      '@type': 'Organization',
      '@id': ORG_ID,
      name: 'Attraccess',
      url: `${SITE}/`,
      logo: { '@type': 'ImageObject', url: `${SITE}/logo-512.png`, width: 512, height: 512 },
      email: 'contact@attraccess.com',
      sameAs: ['https://github.com/Attraccess'],
    },
    {
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      name: 'Attraccess',
      url: `${SITE}/`,
      inLanguage: ['en', 'de'],
      publisher: { '@id': ORG_ID },
    },
    {
      '@type': route.id === 'contact' ? 'ContactPage' : 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: title,
      description,
      inLanguage: locale,
      isPartOf: { '@id': WEBSITE_ID },
      // The guide is about documenting training, not about the product.
      ...(route.id !== 'guide' && { about: { '@id': SOFTWARE_ID } }),
      primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE}/og-${locale}.png`, width: 1200, height: 630 },
      ...(breadcrumbName && { breadcrumb: { '@id': `${url}#breadcrumb` } }),
    },
  ];
  if (route.id === 'home') {
    const plans = Object.fromEntries(copy.pricing.plans.map((plan) => [plan.key, plan]));
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': SOFTWARE_ID,
      name: 'Attraccess',
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: 'Machine access control',
      operatingSystem: 'Linux, Docker',
      url: `${SITE}/`,
      description: copy.meta.description,
      image: `${SITE}/og-${locale}.png`,
      softwareHelp: { '@type': 'CreativeWork', url: `https://docs.attraccess.com/${locale}/` },
      license: 'https://github.com/Attraccess/Attraccess/blob/main/LICENSE.md',
      publisher: { '@id': ORG_ID },
      // Free only for non-profits; commercial use is licensed on request. A bare "price: 0" read as free for everyone.
      offers: [
        { '@type': 'Offer', name: plans.nonprofit.name, price: '0', priceCurrency: 'EUR', description: plans.nonprofit.body },
        { '@type': 'Offer', name: plans.commercial.name, description: plans.commercial.body, url: `${SITE}${ROUTES.find((r) => r.id === 'contact').paths[locale]}` },
      ],
    });
  }
  if (route.id === 'guide') {
    graph.push({
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: copy.guide.title,
      description,
      inLanguage: locale,
      dateModified: route.updated,
      image: `${SITE}/og-${locale}.png`,
      author: { '@id': ORG_ID },
      publisher: { '@id': ORG_ID },
      mainEntityOfPage: { '@id': `${url}#webpage` },
    });
  }
  if (breadcrumbName) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${url}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Attraccess', item: home },
        { '@type': 'ListItem', position: 2, name: breadcrumbName },
      ],
    });
  }
  // `<` is escaped so copy can never close the script element.
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

// The browser-language redirect in index.html needs the en ↔ de path pairs; keep them in sync with ROUTES.
const languagePairs = Object.fromEntries(ROUTES.filter((r) => r.paths.en !== r.paths.de).map((r) => [r.paths.en, r.paths.de]));

const outputFile = (urlPath) => {
  if (urlPath === '/404') return path.join(dist, '404.html');
  return path.join(dist, urlPath, 'index.html');
};

const OG_LOCALE = { en: 'en_US', de: 'de_DE' };

// Pages and languages are separate chunks (src/pages/registry.tsx, src/i18n/load.ts). Preload the ones
// a page needs, so they download alongside the main bundle instead of after it has run.
const manifestFile = path.join(dist, '.vite', 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
function chunkFiles(key, seen = new Set()) {
  const chunk = manifest[key];
  if (!chunk) throw new Error(`${key} is not in the Vite manifest`);
  if (chunk.isEntry || seen.has(key)) return seen;
  seen.add(key);
  for (const imported of chunk.imports ?? []) chunkFiles(imported, seen);
  return seen;
}
// The page is fully prerendered and styled inline, so JavaScript only adds interactivity. It starts
// after the first frame: when it was ready earlier (fast machines, warm cache) it ran before the first
// paint and delayed it, and Lighthouse's mobile simulation then counted ~190 KB of scripts against FCP and LCP.
// The entry's own imports (Vite's modulepreload links) and the page's chunks load in parallel.
const entryScript = /<script type="module" crossorigin src="(\/assets\/[^"]+\.js)"><\/script>\n?/;
const vitePreload = /<link rel="modulepreload" crossorigin href="(\/assets\/[^"]+\.js)">\n?/g;
const entryFile = template.match(entryScript)?.[1];
if (!entryFile) throw new Error('index.html has no module entry script');
const entryPreloads = [...template.matchAll(vitePreload)].map((match) => match[1]);
const pageTemplate = template.replace(entryScript, '').replace(/\s*<link rel="modulepreload" crossorigin href="\/assets\/[^"]+\.js">/g, '');
function scriptLoader(pageId, locale) {
  const chunks = [...new Set([...chunkFiles(PAGE_MODULES[pageId]), ...chunkFiles(COPY_MODULES[locale])])].map((key) => `/${manifest[key].file}`);
  // Serialised as JSON with `<` escaped, so no file name can end the script or break out of a string.
  const js = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
  const preloads = js([...new Set([...entryPreloads, ...chunks])]);
  return `<script type="module">const s=()=>{for(const h of ${preloads}){const l=document.createElement('link');l.rel='modulepreload';l.crossOrigin='';l.href=h;document.head.append(l)}import(${js(entryFile)})};requestAnimationFrame(()=>setTimeout(s,0))</script>`;
}
// Preload the two latin fonts the first screen renders with (Inter for body text, Bricolage for
// headings), so they download alongside the stylesheet instead of after it.
const fontPreloads = readdirSync(path.join(dist, 'assets'))
  .filter((file) => /^(inter|bricolage-grotesque)-latin-wght-normal-.*\.woff2$/.test(file))
  .map((file) => `<link rel="preload" href="/assets/${file}" as="font" type="font/woff2" crossorigin />`);
if (fontPreloads.length !== 2) throw new Error(`Expected 2 font preloads, found ${fontPreloads.length}`);

const written = new Set();
for (const route of ROUTES) {
  const translated = route.paths.en !== route.paths.de;
  for (const locale of translated ? ['en', 'de'] : [route.contentLocale ?? 'en']) {
    const urlPath = route.paths[locale];
    if (written.has(urlPath)) continue;
    written.add(urlPath);
    const copy = COPY[locale];
    const { title, description } = titleFor(route.id, copy);
    const url = `${SITE}${urlPath}`;
    const head = [
      ...fontPreloads,
      route.indexable ? `<link rel="canonical" href="${url}" />` : '<meta name="robots" content="noindex, follow" />',
      ...(translated && route.indexable
        ? [
            `<link rel="alternate" hreflang="en" href="${SITE}${route.paths.en}" />`,
            `<link rel="alternate" hreflang="de" href="${SITE}${route.paths.de}" />`,
            `<link rel="alternate" hreflang="x-default" href="${SITE}${route.paths.en}" />`,
          ]
        : []),
      '<meta property="og:site_name" content="Attraccess" />',
      '<meta property="og:type" content="website" />',
      `<meta property="og:url" content="${url}" />`,
      `<meta property="og:title" content="${escape(title)}" />`,
      `<meta property="og:description" content="${escape(description)}" />`,
      `<meta property="og:image" content="${SITE}/og-${locale}.png" />`,
      '<meta property="og:image:type" content="image/png" />',
      '<meta property="og:image:width" content="1200" />',
      '<meta property="og:image:height" content="630" />',
      `<meta property="og:image:alt" content="${escape(copy.meta.ogImageAlt)}" />`,
      `<meta property="og:locale" content="${OG_LOCALE[locale]}" />`,
      ...(translated ? [`<meta property="og:locale:alternate" content="${OG_LOCALE[locale === 'en' ? 'de' : 'en']}" />`] : []),
      '<meta name="twitter:card" content="summary_large_image" />',
      ...(route.indexable ? [`<script type="application/ld+json">${structuredData(route, locale, url, title, description)}</script>`] : []),
    ].join('\n    ');

    // Replacement functions, not strings: copy containing "$&" or "$'" must be inserted literally.
    const appHtml = await render(route.id, locale);
    const html = pageTemplate
      .replace('<html lang="en">', () => `<html lang="${route.contentLocale ?? locale}">`)
      .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(title)}</title>`)
      .replace(/<meta name="description" content="[^"]*" \/>/, () => `<meta name="description" content="${escape(description)}" />`)
      .replace('<!--head-meta-->', () => head)
      .replace(/\/\*language-pairs\*\/ \{[^}]*\}/, () => JSON.stringify(languagePairs))
      .replace('<div id="root"><!--app-html--></div>', () => `<div id="root" data-page="${route.id}" data-locale="${locale}">${appHtml}</div>`)
      .replace('</body>', () => `  ${scriptLoader(route.id, locale)}\n  </body>`);
    if (html.includes('<!--app-html-->') || html.includes('/*language-pairs*/')) throw new Error(`Template placeholders left in ${urlPath}`);

    const file = outputFile(urlPath);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, html);
    console.info(`prerendered ${urlPath.padEnd(14)} → ${path.relative(root, file)}`);
  }
}

// Google only uses <lastmod> when it is reliably accurate, so it comes from the date maintained with each
// route. The build date would change on every deploy, and the production build has no git history.
for (const { id, updated } of ROUTES.filter((r) => r.indexable)) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(updated ?? '')) throw new Error(`Page "${id}" needs an \`updated\` date in src/lib/routes.ts`);
}
const urls = ROUTES.filter((r) => r.indexable).flatMap((route) =>
  ['en', 'de'].map(
    (locale) => `  <url>
    <loc>${SITE}${route.paths[locale]}</loc>
    <lastmod>${route.updated}</lastmod>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE}${route.paths.en}"/>
    <xhtml:link rel="alternate" hreflang="de" href="${SITE}${route.paths.de}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${route.paths.en}"/>
  </url>`,
  ),
);
writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`,
);
writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.info('wrote sitemap.xml and robots.txt');

rmSync(ssrDir, { recursive: true, force: true });
rmSync(path.dirname(manifestFile), { recursive: true, force: true });
