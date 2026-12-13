// Reads the few things check-seo.mjs needs from our own prerendered HTML.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'", '#39': "'", nbsp: ' ' };
const decode = (text) => text.replace(/&(amp|lt|gt|quot|#x27|#39|nbsp);/g, (_, name) => ENTITIES[name]);

// A comment, an element without readable text, any other tag, or the text between them.
const TOKEN = /<!--[\s\S]*?-->|<(script|style|svg|noscript)\b[\s\S]*?<\/\1>|<[^>]+>|[^<]+/g;
/** Tags inside a sentence; every other tag separates words. React's text-node comments don't. */
const INLINE = /^<(?:!--|\/?(?:strong|em|b|i|a)\b)/;

/** Visible text of the page body, with whitespace collapsed. Only for comparing text, the result is never used as HTML. */
export function pageText(html) {
  const body = html.match(/<body[\s\S]*<\/body>/)?.[0] ?? html;
  const parts = Array.from(body.matchAll(TOKEN), ([token]) => {
    if (!token.startsWith('<')) return token;
    return INLINE.test(token) ? '' : ' ';
  });
  return decode(parts.join('')).replace(/\s+/g, ' ').trim();
}

const attributes = (tag) => Object.fromEntries([...tag.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map(([, name, value]) => [name.toLowerCase(), decode(value)]));

export function readHead(html) {
  const metas = [...html.matchAll(/<meta\b[^>]*>/g)].map(([tag]) => attributes(tag));
  const links = [...html.matchAll(/<link\b[^>]*>/g)].map(([tag]) => attributes(tag));
  return {
    title: decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''),
    description: metas.find((meta) => meta.name === 'description')?.content ?? '',
    robots: metas.find((meta) => meta.name === 'robots')?.content ?? '',
    canonical: links.find((link) => link.rel === 'canonical')?.href ?? '',
    alternates: Object.fromEntries(links.filter((link) => link.rel === 'alternate' && link.hreflang).map((link) => [link.hreflang, link.href])),
    h1: [...html.matchAll(/<h1\b[\s\S]*?<\/h1>/g)].map(([tag]) => pageText(tag)),
    jsonLd: [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => match[1]),
  };
}

const normalise = (text) => text.toLowerCase().replace(/[-‑–­]/g, '').replace(/\s+/g, ' ');

/** Terms the text doesn't contain. Case, hyphens and soft hyphens don't count: "non-profit" covers "nonprofit". */
export function missingTerms(terms, text) {
  const haystack = normalise(text);
  return terms.filter((term) => !haystack.includes(normalise(term)));
}
