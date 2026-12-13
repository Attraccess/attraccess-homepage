import { buttonVariants } from '@heroui/react';
import { useSyncExternalStore } from 'react';
import { analyticsEnabled, privacySignal, trackEvent } from '../lib/analytics';
import { getConsent, isConsentOpen, reopenConsent, setConsent, subscribeConsent } from '../lib/consent';
import { pathFor } from '../lib/routes';
import { useSite } from '../lib/site';

/**
 * Opt-in for session replays and heatmaps (privacy policy, section 4a). Shown only where tracking runs
 * at all, and not to visitors who send Do Not Track or Global Privacy Control. Both choices are equally
 * prominent; "Privacy settings" in the footer opens it again.
 */
export function ConsentBanner() {
  const { copy, locale, page } = useSite();
  const c = copy.consent;
  // The server snapshot is "closed": prerendered HTML never contains the banner, so hydration stays
  // consistent and React shows it right after.
  const open = useSyncExternalStore(subscribeConsent, () => isConsentOpen() && canAsk(), () => false);

  // The privacy policy itself must stay readable without a choice.
  if (!open || page === 'privacy') return null;

  function choose(value: 'granted' | 'denied') {
    const before = getConsent();
    setConsent(value);
    trackEvent('replay-consent', { choice: value });
    // The recorder cannot be stopped once running: a withdrawal reloads the page without it.
    if (before === 'granted' && value === 'denied') window.location.reload();
  }

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-label={c.label}
      data-analytics-ignore
      data-umami-block
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-2xl border border-border bg-surface p-5 text-sm shadow-float sm:bottom-5 sm:p-6"
    >
      <h2 className="text-base font-bold">{c.title}</h2>
      <p className="mt-2 leading-relaxed text-muted">
        {c.body}{' '}
        <a href={pathFor('privacy', locale)} className="text-accent underline underline-offset-2">
          {c.more}
        </a>
        .
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => choose('granted')} className={buttonVariants({ variant: 'primary', size: 'md' })}>
          {c.accept}
        </button>
        <button type="button" onClick={() => choose('denied')} className={buttonVariants({ variant: 'primary', size: 'md' })}>
          {c.decline}
        </button>
      </div>
    </section>
  );
}

function canAsk(): boolean {
  return analyticsEnabled() && !privacySignal();
}

const noSubscription = () => () => undefined;

/** Footer entry that reopens the banner; rendered after hydration and only where the banner can show. */
export function ConsentSettingsLink({ className }: { className?: string }) {
  const { copy } = useSite();
  const available = useSyncExternalStore(noSubscription, canAsk, () => false);
  if (!available) return null;
  return (
    <button type="button" onClick={reopenConsent} className={className}>
      {copy.footer.privacySettings}
    </button>
  );
}
