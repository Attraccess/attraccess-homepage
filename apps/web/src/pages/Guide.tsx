import { ArrowRight } from 'lucide-react';
import { USE_CASE_IDS, pathFor, routeFor } from '../lib/routes';
import { useSite } from '../lib/site';
import { GuideContentDe } from './GuideDe';
import { GuideContentEn } from './GuideEn';

/**
 * Guide to documenting machine inductions. The two languages are separate texts, not translations: the
 * German one covers German law, the English one good practice with UK and US sources.
 */
export function GuidePage() {
  const { copy, locale } = useSite();
  const updated = routeFor('guide').updated as string;
  const date = new Intl.DateTimeFormat(locale === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(updated));
  return (
    <div className="mx-auto max-w-3xl px-6 pb-24 pt-36">
      <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-accent print:text-black">{copy.useCases.guide}</p>
      {/* `legal` is the site's style for long text. */}
      <article className="legal mt-4">{locale === 'de' ? <GuideContentDe title={copy.guide.title} /> : <GuideContentEn title={copy.guide.title} />}</article>
      <p className="mt-10 text-sm text-muted print:text-black">
        Attraccess · {copy.guide.updated}: <time dateTime={updated}>{date}</time>
      </p>
      <ul className="mt-6 space-y-3 print:hidden">
        {USE_CASE_IDS.map((id) => (
          <li key={id}>
            <a href={pathFor(id, locale)} className="inline-flex items-center gap-2 text-accent hover:underline">
              {copy.useCases.pages[id].card.title}
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
