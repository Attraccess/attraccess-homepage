import type { Locale } from '../lib/site';
import { keepDashes } from '../lib/text';
import type { Copy } from './en';

/** Loads one language's copy, so a page doesn't ship the other language too. */
export async function loadCopy(locale: Locale): Promise<Copy> {
  const copy = locale === 'de' ? (await import('./de')).de : (await import('./en')).en;
  return keepDashes(copy);
}

/** Source module of each language, for the modulepreload links scripts/prerender.mjs writes. */
export const COPY_MODULES: Record<Locale, string> = { en: 'src/i18n/en.ts', de: 'src/i18n/de.ts' };
