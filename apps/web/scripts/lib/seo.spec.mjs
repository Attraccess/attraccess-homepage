import { describe, expect, it } from 'vitest';
import { missingTerms, pageText, readHead } from './seo.mjs';

const HTML = `<html><head><title>A &amp; B</title><meta name="description" content="&quot;Hi&quot;"/><link rel="canonical" href="https://x/"/>
<link rel="alternate" hrefLang="de" href="https://x/de/"/><script type="application/ld+json">{"a":1}</script></head>
<body><h1>One<span>two</span></h1><p>costs <!-- -->5<!-- --> <strong>Euro</strong>.</p><script>hidden()</script></body></html>`;

describe('seo helpers', () => {
  it('reads the head', () => {
    const head = readHead(HTML);
    expect(head).toMatchObject({ title: 'A & B', description: '"Hi"', canonical: 'https://x/', alternates: { de: 'https://x/de/' }, h1: ['One two'] });
    expect(head.jsonLd).toEqual(['{"a":1}']);
  });

  it('reads visible text only', () => {
    expect(pageText(HTML)).toBe('One two costs 5 Euro.');
  });

  it('ignores case and hyphens when looking for terms', () => {
    expect(missingTerms(['nonprofit', 'makerspace', 'rfid'], 'Non-profit Makerspaces')).toEqual(['rfid']);
  });
});
