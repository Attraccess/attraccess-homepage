import { describe, expect, it } from 'vitest';
import { compare, otherCountries, parseCsv, readConsoleExport, readLookups, untracked } from './rank.mjs';

const HEADER = 'date,engine,query,country,language,tool,position,url\n';
const QUERIES = [{ id: 1, query: 'zugang für maschinen', locales: ['de'], page: 'home', tier: 'A' }];

describe('rank check', () => {
  it('parses quoted fields, a BOM and CRLF', () => {
    expect(parseCsv('\uFEFFa,b\r\n"x, ""y""",2\r\n')).toEqual([{ a: 'x, "y"', b: '2' }]);
  });

  it('reads English and German console exports', () => {
    const en = readConsoleExport('Top queries,Clicks,Impressions,CTR,Position\nFoo Bar,1,20,5%,12.5\n');
    const de = readConsoleExport('Häufigste Suchanfragen,Klicks,Impressionen,CTR,Position\nfoo bar,1,20,"5 %","12,5"\n');
    expect(en.get('foo bar')).toEqual({ position: 12.5, impressions: 20 });
    expect(de).toEqual(en);
    expect(readConsoleExport('Query,Impressions,Position\nfoo,"1,234",2.5\n').get('foo')).toEqual({ position: 2.5, impressions: 1234 });
    expect(readConsoleExport('Suchanfrage;Impressionen;Position\nfoo;1.234;2,5\n').get('foo')).toEqual({ position: 2.5, impressions: 1234 });
    expect(() => readConsoleExport('Top pages,Clicks\n/,1\n')).toThrow('no query column');
  });

  it('compares the newest lookup with the oldest, per engine', () => {
    const lookups = readLookups(
      `${HEADER}2027-01-20,google,Zugang für  Maschinen,DE,de,manual,9,https://example.org/\n2027-01-01,google,zugang für maschinen,DE,de,manual,>10,\n`,
    );
    const [google, bing] = compare(QUERIES, lookups);
    expect([google.baseline.label, google.current.label, google.top10]).toEqual(['>10', '9', true]);
    expect([bing.current, bing.top10]).toEqual([null, false]);
  });

  it('keeps lookups from another country out of the comparison', () => {
    const lookups = readLookups(`${HEADER}2027-01-01,google,zugang für maschinen,DE,de,manual,>20,\n2027-01-20,google,zugang für maschinen,AT,de,manual,8,https://example.org/\n`);
    expect(compare(QUERIES, lookups)[0].current.label).toBe('>20');
    expect(compare(QUERIES, lookups)[0].top10).toBe(false);
    expect(otherCountries(lookups).map((l) => l.country)).toEqual(['AT']);
  });

  it('never counts a query as top 10 without a lookup that found it there', () => {
    const consoles = { google: new Map([['zugang für maschinen', { position: 3, impressions: 5 }]]) };
    expect(compare(QUERIES, [], consoles)[0].top10).toBe(false);
    expect(compare(QUERIES, readLookups(`${HEADER}2027-01-01,google,zugang für maschinen,DE,de,manual,>5,\n`))[0].top10).toBe(false);
    expect(compare(QUERIES, readLookups(`${HEADER}2027-01-01,google,zugang für maschinen,DE,de,manual,11,https://example.org/\n`))[0].top10).toBe(false);
  });

  it('rejects incomplete lookups and names untracked ones', () => {
    expect(() => readLookups(`${HEADER}2027-01-01,google,x,DE,de,manual,3,\n`)).toThrow('needs the url');
    expect(() => readLookups(`${HEADER}1.1.2027,google,x,DE,de,manual,>10,\n`)).toThrow('YYYY-MM-DD');
    expect(() => readLookups(`${HEADER}2027-02-30,google,x,DE,de,manual,>10,\n`)).toThrow('real day');
    expect(() => readLookups(`${HEADER}2027-01-01,google,x,DE,de,manual,top,\n`)).toThrow('position');
    expect(untracked(QUERIES, readLookups(`${HEADER}2027-01-01,google,typo,DE,de,manual,>10,\n`))).toEqual(['typo|de']);
  });
});
