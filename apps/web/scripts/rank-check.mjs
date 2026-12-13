#!/usr/bin/env node
// Prints the current search position of every tracked query (seo/queries.json) next to its baseline, and
// lists everything that is not in the top 10. Google and Bing are reported separately.
//
// It requests nothing: positions come from lookups made by hand and from console exports. Keep those files
// in seo/private/ (gitignored), because this repository is public. See "Search positions" in README.md.
//
//   pnpm rank [--lookups seo/private/lookups.csv] [--gsc seo/private/Queries.csv] [--bing seo/private/Keywords.csv]
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { compare, otherCountries, readConsoleExport, readLookups, untracked } from './lib/rank.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Typos in the files are the normal case: say what is wrong, without a stack trace.
process.on('uncaughtException', (error) => {
  console.error(error.message);
  process.exit(1);
});

const { values } = parseArgs({
  // pnpm passes a "--" through to the script.
  args: process.argv.slice(2).filter((arg) => arg !== '--'),
  options: { lookups: { type: 'string', default: path.join(root, 'seo/private/lookups.csv') }, gsc: { type: 'string' }, bing: { type: 'string' } },
});

/** Paths are relative to where the command was typed, also when pnpm changed into apps/web. */
const read = (file) => {
  const full = path.resolve(process.env.INIT_CWD ?? process.cwd(), file);
  if (existsSync(full)) return readFileSync(full, 'utf8');
  console.error(`File not found: ${full}`);
  process.exit(1);
};

const queries = JSON.parse(readFileSync(path.join(root, 'seo/queries.json'), 'utf8'));
const lookups = readLookups(read(values.lookups));
if (lookups.length === 0) console.warn(`No lookups in ${values.lookups}: every query counts as not measured`);
const rows = compare(queries, lookups, {
  google: values.gsc && readConsoleExport(read(values.gsc)),
  bing: values.bing && readConsoleExport(read(values.bing)),
});

const show = (lookup) => (lookup ? `${lookup.label} (${lookup.date})` : 'not measured');
for (const engine of ['google', 'bing']) {
  const own = rows.filter((row) => row.engine === engine);
  console.info(`\n# ${engine === 'google' ? 'Google' : 'Bing'}\n`);
  console.info('| # | Tier | Query | Language | Baseline | Current | Ranking URL | Console average |\n| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const row of own) {
    const average = row.console ? `${row.console.position} (${row.console.impressions} impressions)` : '–';
    console.info(`| ${row.id} | ${row.tier} | ${row.query} | ${row.language} | ${show(row.baseline)} | ${show(row.current)} | ${row.current?.url || '–'} | ${average} |`);
  }
  const outside = own.filter((row) => !row.top10);
  console.info(`\nIn the top 10: ${own.length - outside.length} of ${own.length}. Not in the top 10, or not measured:`);
  for (const row of outside) console.info(`- ${row.query} (${row.language}, tier ${row.tier}): ${row.current ? row.current.label : 'not measured'}`);
}

const others = otherCountries(lookups);
if (others.length > 0) {
  console.info('\n# Other countries (not part of the comparison)\n');
  for (const l of others) console.info(`- ${l.engine}, ${l.country}: ${l.query} (${l.language}): ${show(l)}`);
}

const unknown = untracked(queries, lookups);
if (unknown.length > 0) console.warn(`\nIgnored, not in seo/queries.json: ${unknown.join(', ')}`);
