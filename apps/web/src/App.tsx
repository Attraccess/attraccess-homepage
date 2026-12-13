import { LazyMotion } from 'motion/react';
import type { ComponentType } from 'react';
import type { Copy } from './i18n/en';
import { SiteProvider, type Locale } from './lib/site';
import type { PageId } from './lib/routes';
import { Nav } from './sections/Nav';
import { Footer } from './sections/Closing';
import { ConsentBanner } from './components/ConsentBanner';

const loadMotionFeatures = () => import('./lib/motionFeatures').then((module) => module.default);

/** `Page` and `copy` are loaded before rendering (see pages/registry.tsx and i18n/load.ts). */
export function App({ page, locale, copy, Page }: { page: PageId; locale: Locale; copy: Copy; Page: ComponentType }) {
  return (
    <SiteProvider page={page} locale={locale} copy={copy}>
      {/* Motion's features (~30 KB) load in their own chunk instead of the main bundle. */}
      <LazyMotion features={loadMotionFeatures}>
        <Nav />
        <main id="main">
          <Page />
        </main>
        <Footer />
        <ConsentBanner />
      </LazyMotion>
    </SiteProvider>
  );
}
