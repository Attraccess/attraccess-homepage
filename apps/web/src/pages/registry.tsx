// Each page is its own chunk, so a visitor only downloads the page they open (the legal pages alone
// are ~40 KB of text). main.tsx and entry-server.tsx both await the loader before rendering, so
// hydration never meets a page that is still loading.
import type { ComponentType } from 'react';
import type { PageId } from '../lib/routes';

export const PAGE_LOADERS: Record<PageId, () => Promise<ComponentType>> = {
  home: () => import('./Home').then((m) => m.HomePage),
  kritis: () => import('./UseCase').then((m) => () => <m.UseCasePage id="kritis" />),
  industry: () => import('./UseCase').then((m) => () => <m.UseCasePage id="industry" />),
  research: () => import('./UseCase').then((m) => () => <m.UseCasePage id="research" />),
  makerspace: () => import('./UseCase').then((m) => () => <m.UseCasePage id="makerspace" />),
  workshop: () => import('./UseCase').then((m) => () => <m.UseCasePage id="workshop" />),
  guide: () => import('./Guide').then((m) => m.GuidePage),
  contact: () => import('./Contact').then((m) => m.ContactPage),
  credits: () => import('./Credits').then((m) => m.CreditsPage),
  privacy: () => import('./Legal').then((m) => m.PrivacyPage),
  terms: () => import('./Legal').then((m) => m.TermsPage),
  imprint: () => import('./Legal').then((m) => m.ImprintPage),
  notFound: () => import('./NotFound').then((m) => m.NotFoundPage),
};

/** Source module of each page, for the modulepreload links scripts/prerender.mjs writes. */
export const PAGE_MODULES: Record<PageId, string> = {
  home: 'src/pages/Home.tsx',
  kritis: 'src/pages/UseCase.tsx',
  industry: 'src/pages/UseCase.tsx',
  research: 'src/pages/UseCase.tsx',
  makerspace: 'src/pages/UseCase.tsx',
  workshop: 'src/pages/UseCase.tsx',
  guide: 'src/pages/Guide.tsx',
  contact: 'src/pages/Contact.tsx',
  credits: 'src/pages/Credits.tsx',
  privacy: 'src/pages/Legal.tsx',
  terms: 'src/pages/Legal.tsx',
  imprint: 'src/pages/Legal.tsx',
  notFound: 'src/pages/NotFound.tsx',
};
