/**
 * Opt-in for session replays and click/scroll heatmaps (privacy policy, section 4a). Basic, cookie-free
 * statistics (section 4) never depend on it. The choice is stored under `analytics-consent` in
 * localStorage – documented in the privacy policy, section 3; keep the key in sync.
 */
export const CONSENT_KEY = 'analytics-consent';

export type Consent = 'granted' | 'denied' | null;

const listeners = new Set<() => void>();
let reopened = false;

function read(): Consent {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

export function getConsent(): Consent {
  return typeof window === 'undefined' ? null : read();
}

export function setConsent(value: Exclude<Consent, null>) {
  try {
    localStorage.setItem(CONSENT_KEY, value);
  } catch {
    // Private mode: the choice holds for this page only.
  }
  reopened = false;
  listeners.forEach((listener) => listener());
}

/** Shows the banner again (footer link "privacy settings"), so a choice can be changed or withdrawn. */
export function reopenConsent() {
  reopened = true;
  listeners.forEach((listener) => listener());
}

export function isConsentOpen(): boolean {
  return reopened || getConsent() === null;
}

export function subscribeConsent(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
