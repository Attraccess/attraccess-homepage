// Compares search positions over time. Pure functions; scripts/rank-check.mjs does the reading and printing.

/** Minimal RFC 4180 parser: quoted fields, doubled quotes, CRLF, a BOM; `,` or `;` as separator. */
export function parseCsv(text) {
  const input = text.replace(/^\uFEFF/, '');
  const header = input.slice(0, input.search(/\r?\n|$/));
  const separator = header.includes(',') ? ',' : ';';
  const rows = [[]];
  let field = '';
  let quoted = false;
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') field += input[++i];
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === separator || char === '\n') {
      rows.at(-1).push(field.trim());
      field = '';
      if (char === '\n') rows.push([]);
    } else field += char;
  }
  rows.at(-1).push(field.trim());
  const [names, ...body] = rows.filter((row) => row.some((value) => value !== ''));
  return (body ?? []).map((row) => Object.fromEntries((names ?? []).map((name, i) => [name.toLowerCase(), row[i] ?? ''])));
}

export const normaliseQuery = (query) => query.toLowerCase().replace(/\s+/g, ' ').trim();

const number = (value) => Number(String(value).replace(/[%\s]/g, '').replace(',', '.'));

/** Counts may have a thousands separator: "1,234" in English, "1.234" in German exports. */
const count = (value) => Number(String(value).replace(/\D/g, ''));

/** YYYY-MM-DD, and a day that exists. */
export const isDay = (value) => {
  const time = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) : NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
};

const COLUMNS = {
  query: ['top queries', 'query', 'queries', 'häufigste suchanfragen', 'suchanfrage', 'keyword', 'keywords'],
  impressions: ['impressions', 'impressionen'],
  position: ['position', 'avg. position', 'average position', 'avg position', 'durchschnittliche position'],
};

/** Reads the query export of Search Console ("Queries.csv" in English or German) or of Bing Webmaster Tools. */
export function readConsoleExport(text) {
  const result = new Map();
  const rows = parseCsv(text);
  if (rows.length === 0) return result;
  const column = Object.fromEntries(
    Object.entries(COLUMNS).map(([key, names]) => {
      const found = names.find((name) => name in rows[0]);
      if (!found) throw new Error(`The export has no ${key} column. Columns: ${Object.keys(rows[0]).join(', ')}`);
      return [key, found];
    }),
  );
  for (const row of rows) {
    result.set(normaliseQuery(row[column.query]), { position: number(row[column.position]), impressions: count(row[column.impressions]) });
  }
  return result;
}

/** A position such as "7", or ">10" when the checked results (here the first ten) didn't contain the site. */
function readPosition(value, where) {
  const match = /^(>?)\s*(\d+)$/.exec(value);
  if (!match || Number(match[2]) < 1) throw new Error(`${where}: position must be a number or like ">10", got "${value}"`);
  return { rank: match[1] ? null : Number(match[2]), label: match[1] ? `>${match[2]}` : match[2] };
}

const REQUIRED = ['date', 'engine', 'query', 'country', 'language', 'tool', 'position'];

/** Reads lookups made by hand. Columns: date,engine,query,country,language,tool,position,url */
export function readLookups(text) {
  return parseCsv(text).map((row, i) => {
    const where = `lookup ${i + 1} (${row.query || 'no query'})`;
    for (const name of REQUIRED) if (!row[name]) throw new Error(`${where}: "${name}" is missing`);
    if (!isDay(row.date)) throw new Error(`${where}: date must be a real day as YYYY-MM-DD, got "${row.date}"`);
    const engine = row.engine.toLowerCase();
    if (engine !== 'google' && engine !== 'bing') throw new Error(`${where}: engine must be google or bing, got "${row.engine}"`);
    const position = readPosition(row.position, where);
    if (position.rank !== null && !row.url) throw new Error(`${where}: a position needs the url that ranks`);
    return { ...row, ...position, engine, country: row.country.toUpperCase(), language: row.language.toLowerCase(), query: normaliseQuery(row.query) };
  });
}

/** The market a language is measured in. Positions in different countries can't be compared with each other. */
const MARKETS = { de: 'DE', en: 'US' };

/**
 * One row per query, language and engine, from lookups in that language's market. The oldest lookup is the baseline and the newest the current value. Only
 * a lookup can put a query into the top 10: a console average covers all countries and devices, and is
 * shown next to it as context.
 */
export function compare(queries, lookups, consoles = {}) {
  const rows = [];
  for (const engine of ['google', 'bing']) {
    for (const { id, query, locales, page, tier } of queries) {
      for (const language of locales) {
        const key = normaliseQuery(query);
        const own = lookups
          .filter((l) => l.engine === engine && l.query === key && l.language === language && l.country === MARKETS[language])
          .sort((a, b) => a.date.localeCompare(b.date));
        const current = own.at(-1) ?? null;
        rows.push({
          engine,
          id,
          query,
          language,
          page,
          tier,
          baseline: own[0] ?? null,
          current,
          console: consoles[engine]?.get(key) ?? null,
          top10: current !== null && current.rank !== null && current.rank <= 10,
        });
      }
    }
  }
  return rows;
}

/** Lookups from other countries, for example the UK. They are extra information and no part of the comparison. */
export const otherCountries = (lookups) => lookups.filter((l) => l.country !== MARKETS[l.language]);

/** Lookups whose wording isn't tracked: usually a typo that would otherwise go unnoticed. */
export function untracked(queries, lookups) {
  const known = new Set(queries.flatMap(({ query, locales }) => locales.map((l) => `${normaliseQuery(query)}|${l}`)));
  return [...new Set(lookups.map((l) => `${l.query}|${l.language}`))].filter((key) => !known.has(key));
}
