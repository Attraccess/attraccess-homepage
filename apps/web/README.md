# Attraccess homepage

The marketing site for [Attraccess](https://github.com/Attraccess/Attraccess) at
[attraccess.org](https://attraccess.org): machine access control for companies, research labs,
universities, makerspaces and small workshops.

Vite + React + [HeroUI](https://heroui.com) + Tailwind, with [Motion](https://motion.dev) and
[Lenis](https://lenis.darkroom.engineering) for animation. `pnpm build` prerenders every page to static
HTML in `apps/web/dist/`, so any static web server can host it.

Run these from the repository root; they forward to this app.

```sh
pnpm install
pnpm dev            # http://localhost:4400
pnpm build          # static site → apps/web/dist/
pnpm preview        # serve dist/ on http://localhost:4500
pnpm lint && pnpm typecheck && pnpm test
pnpm check:links    # after a build; add --external to also request every outside URL
pnpm check:seo      # after a build: canonicals, hreflang, titles, sitemap, tracked search queries
```

## Deployment

Production runs in the `netcup` Coolify context at `https://coolify.apps.janjaap.de`.
The `attraccess-homepage` application (`fas9ni9lacimviajcp3cjx3a`) deploys this
repository's `main` branch automatically with Railpack and static hosting. It builds from
the repository root (base directory `/`, so the workspace lockfile is used; the root
`build` script builds this app) and publishes `/apps/web/dist`. Keep SPA fallback disabled: all pages are prerendered.
Its custom nginx configuration is versioned in `deployment/nginx.conf`, including
the custom error page and real HTTP 404 responses for missing routes and assets.

```sh
coolify --context netcup app get fas9ni9lacimviajcp3cjx3a
coolify --context netcup app deployments list fas9ni9lacimviajcp3cjx3a
# Only when a main-branch push did not already queue a deployment:
coolify --context netcup deploy uuid fas9ni9lacimviajcp3cjx3a
```

Keep the existing `VITE_UMAMI_*` variables enabled at build time. Deploying only
requires the production build; the screenshot pipeline runs locally when product
captures need refreshing.

Coolify keeps its own copy of the nginx configuration. After changing `deployment/nginx.conf`, update
`custom_nginx_configuration` of the application and deploy with `--force`.

## Pages

| Path | Page |
| --- | --- |
| `/`, `/de/` | Home (English, German) |
| `/use-cases/critical-infrastructure`, `/de/einsatzbereiche/kritis` | Use case: airports, utilities & KRITIS (German page uses “Sie”) |
| `/use-cases/manufacturing`, `/de/einsatzbereiche/produktion` | Use case: manufacturing & production |
| `/use-cases/labs-and-universities`, `/de/einsatzbereiche/labore-und-hochschulen` | Use case: labs, workshops & universities |
| `/use-cases/makerspaces`, `/de/einsatzbereiche/makerspaces` | Use case: makerspaces, FabLabs & non-profits |
| `/use-cases/small-workshops`, `/de/einsatzbereiche/werkstaetten` | Use case: small businesses, woodworking & coworking workshops |
| `/guides/machine-training-records`, `/de/ratgeber/maschinenunterweisung-dokumentieren` | Guide: documenting machine training (separate texts per language, not translations) |
| `/contact`, `/de/contact` | Contact – prepares an email, nothing is sent to the site |
| `/credits`, `/de/credits` | Image credits & licenses |
| `/datenschutz`, `/agb`, `/impressum` | Legal pages (German only) |
| `/404` | Not found (`apps/web/dist/404.html`) |

Routes live in `src/lib/routes.ts`; prerendering, the sitemap, the language switch and the language
redirect all read from there. Adding a page also takes an entry in `src/pages/registry.tsx`, its title in
`titleFor` (`scripts/prerender.mjs`; use-case pages have it in their copy), the language pair in `index.html` (a test compares it with `routes.ts`) and, for a use case, an icon in
`src/components/useCaseIcons.ts`.

Set `updated` in `routes.ts` to the current date when a page's content changes noticeably. It becomes the
sitemap's `lastmod`. The build never fills in a date itself, because search engines ignore `lastmod` once it
turns out to be wrong.

The legal statements in the guide (`src/pages/GuideDe.tsx`, `GuideEn.tsx`) link to the official text they were
checked against. Check them again before changing one.

## Language and theme

- **Language** – on first visit, the pre-paint script in `index.html` sends visitors to the English or
  German version based on their browser's preferred languages. The language switch links
  to the clean URL of the other version; that script stores the choice (`localStorage.language`) on click,
  so it also works before React has loaded. Links between translated pages are never redirected, which keeps the
  choice even when storage is blocked. The legal pages and the 404 page exist in one language only, so after
  them the stored choice or the browser language decides again. Old `?lang=` links still work and end on the clean URL. Crawlers are never redirected, and every page
  carries `hreflang` alternates.
- **Theme** – follows the operating system (live) until someone uses the toggle
  (`localStorage.theme`).

Both storage keys are documented in the privacy policy (`/datenschutz`, section 3). Keep them in sync.

## Search positions

`seo/queries.json` lists the searches we want to be found for. Each one belongs to exactly one page, and
`pnpm check:seo` (also in CI) fails when that page is gone, not indexable or no longer uses the words in `terms`.
Tier A is the first priority, tier B has much stronger competition. Reword a query only with evidence of what
people search for, such as the Search Console, because the old measurements no longer apply to the new wording.

Positions are measured by hand. Don't scrape result pages, and stop when Google shows a CAPTCHA.

1. Open a signed-out browser window and search on the first two result pages:
   German queries with `https://www.google.com/search?hl=de&gl=de&pws=0&q=…`, English ones with
   `hl=en&gl=us`; on Bing use `cc=de&setlang=de` and `cc=us&setlang=en`. Count organic results only.
2. Add one line per search to `apps/web/seo/private/lookups.csv`. Write `>20` if the site is not in the first 20 results.

   ```csv
   date,engine,query,country,language,tool,position,url
   2027-01-15,google,example query,DE,de,manual,12,https://attraccess.org/de/
   2027-01-15,google,another example,DE,de,manual,>20,
   ```
3. Optionally export the queries from the Search Console (Performance → Export → CSV, `Queries.csv`) and Bing
   Webmaster Tools (Search Performance → Keywords). Set the date range first.
   German queries are compared in `DE` and English ones in `US`. Lookups from other countries are listed separately.
4. Print the comparison with the oldest lookup of each query, and everything that is not in the top 10:

   ```sh
   pnpm rank --gsc ~/Downloads/Queries.csv --bing ~/Downloads/Keywords.csv
   ```

Only a lookup counts as a position. The console average mixes countries and devices, so it is shown for context.

**This repository is public: never commit lookups, exports or results.** `seo/private/` is gitignored; the
shared record is a document in the team's Outline.

## Analytics

Self-hosted [Umami](https://umami.is) without cookies, configured at **build time**:

| Variable | Purpose |
| --- | --- |
| `VITE_UMAMI_HOST` | Umami host, e.g. `umami.example.org`. Analytics is off when unset. |
| `VITE_UMAMI_WEBSITE_ID` | Website id from Umami. Analytics is off when unset. |
| `VITE_UMAMI_SCRIPT` | Renamed tracker script (default `script.js`). |
| `VITE_UMAMI_RECORDER` | Renamed replay/heatmap recorder script (default `recorder.js`). Loaded only after opt-in. |

Nothing is tracked in dev builds. Besides page views, only `contact-submit` and `newsletter-subscribe` are
recorded, as listed in the privacy policy (section 4). Update the policy before tracking anything else.

## Product screenshots

Every screenshot is a real capture of the Attraccess app, running against a throw-away database
filled with a fictional makerspace. One command regenerates all of them (both languages and themes,
desktop and mobile) plus the Open Graph images. It needs a bootstrapped checkout of the main repo:

```sh
ATTRACCESS_REPO=/path/to/Attraccess pnpm screenshots            # or: --locale de --only resources,kiosk
```

Per language it starts `pnpm serve` in that checkout with `STORAGE_ROOT=storage/website-demo-<locale>`
(gitignored there, the normal dev database is untouched), seeds members, machines, introductions,
maintenance, usage history, projects, billing and the laser cutter's flow (`scripts/seed-demo.mjs`), then
captures with Playwright (`scripts/capture-screenshots.mjs`). Full-size PNGs go to `screenshots-raw/`
(gitignored); `scripts/optimize-screenshots.mjs` writes the WebP files in `public/screenshots/`.
Demo logins: `alex.morgan` (en) / `anna.becker` (de), password `Demo1234!`.

Machine and project photos in the demo data are CC BY 2.0 / CC0 images. Their attribution lives in
`demo/images/credits.json`, which feeds the `/credits` page. A test rejects other licenses (no
ShareAlike, since cropped copies end up inside our screenshots).

## Interactive reader

The "Try the reader" section is an HTML twin of the Attractap firmware: the CAD render and screen
geometry come from the desktop simulator, colours from the firmware's `theme.hpp` and the font is
Montserrat, like on the device. The state machine is `src/lib/reader.ts` (unit-tested). The session
summary screen is being brought to the real firmware in ATT-1139.
