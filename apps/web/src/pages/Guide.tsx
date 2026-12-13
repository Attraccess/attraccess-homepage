import { ArrowRight } from 'lucide-react';
import { pathFor, routeFor } from '../lib/routes';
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
      <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-accent">{copy.useCases.guide}</p>
      {/* `legal` is the site's style for long text. */}
      <article className="legal mt-4">{locale === 'de' ? <GuideContentDe /> : <GuideContentEn />}</article>
      <p className="mt-10 text-sm text-muted">
        Attraccess · <time dateTime={updated}>{date}</time>
      </p>
      <a href={pathFor('industry', locale)} className="mt-6 inline-flex items-center gap-2 text-accent hover:underline">
        {copy.useCases.pages.industry.card.title}
        <ArrowRight className="size-4" aria-hidden />
      </a>
    </div>
  );
}
