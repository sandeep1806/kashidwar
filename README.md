# Kashi — काशी · The City of Light

A cinematic, multilingual tourism site for Varanasi. One scroll is one night-to-dawn on the Ganga: a diya is lit, the sky warms from night to saffron, and the journey ends at the Ganga Aarti.

Built with Next.js 16 (App Router, Turbopack), Tailwind CSS 4, GSAP + Lenis, React Three Fiber (hero only), react-leaflet and next-intl. Thirteen languages: Hindi (default), English, Tamil, Telugu, Kannada, Malayalam, Bengali, Odia, Assamese, Marathi, Gujarati, Punjabi, Sanskrit.

## Setup

```bash
npm install
npm run dev        # http://localhost:3000/hi
npm run build && npm start
npm run lint
```

Node ≥ 20.9 (developed on 22). Copy `.env.example` to `.env.local` if you want CARTO map tiles or a custom site URL:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata, sitemap, robots, JSON-LD. Set in `wrangler.jsonc` → `vars` (and in Workers Builds) to `https://kashidwar.com` |
| `NEXT_PUBLIC_IMAGE_OPTIMIZATION` | `on` once Cloudflare Images is enabled on the zone; `off` (default) serves photos unchanged |
| `NEXT_PUBLIC_MAP_TILE_URL` / `NEXT_PUBLIC_MAP_ATTRIBUTION` / `NEXT_PUBLIC_MAP_TILES_ARE_DARK` | Map tile provider (default: OpenStreetMap darkened with CSS) |

Docs that steer the work: `CLAUDE.md` (rules), `DESIGN.md` (design system), `PROMPTS.md` (phases), `PROGRESS.md` (what was built and why), `DEPENDENCIES.md` (versions), `TRANSLATION_REVIEW.md` (what native speakers should check).

## Where things live

```
app/[locale]/        layout (fonts, sky, loader, switcher, sound), page, error, not-found
app/sitemap.ts       app/robots.ts   app/icon.svg
components/hero/     SVG fallback + lazy R3F scene (Water, Diyas, Rig)
components/sections/ DayInKashi, Places, Faiths, Projects, Festivals, Food, Itineraries, Practical, AartiFinale
components/motion/   SmoothScroll (GSAP + Lenis provider), SunriseBackground, Reveal, StaggerCards, RippleWipe, TextReveal, IncenseCursor
components/ui/       PlaceCard, Modal, KashiMap, FaithGlyph, DiyaGlyph, LanguageSwitcher, SoundToggle, SectionHeading, JsonLd
content/             places.json, projects.json, faiths.json, festivals.json, food.json, itineraries.json,
                     photos.json + credits.json (generated), i18n/ (regional prose and photo alt text)
messages/            <locale>.json — every UI string
lib/                 content.ts (types + localize), i18n/, fonts.ts, gsap.ts, device.ts, ambient.ts, site.ts
public/media/        art/ (fallback scene SVGs), og/ (OpenGraph images), photos/<group>/ (generated AVIF + WebP)
```

## Editing content

Copy never lives in JSX. UI strings are in `messages/<locale>.json`; descriptive content is in `content/*.json` and is typed in `lib/content.ts`.

Every entry has English prose plus an optional `i18n.hi` block for Hindi overrides. The 11 regional locales keep the same override shape in `content/i18n/entries/<locale>.json` (keyed by kind and id), loaded per locale so the shared files stay small in the Worker bundle; call `await loadEntryTranslations(locale)` before `localize` in new server code:

```json
{
  "id": "assi-ghat",
  "name_en": "Assi Ghat", "name_hi": "अस्सी घाट",
  "faith": ["hindu"], "type": "ghat",
  "lat": 25.2883, "lng": 83.0064, "coordsVerified": true,
  "summary": "...", "bestTime": "...", "tips": ["..."],
  "image": "/media/places/assi-ghat.jpg",
  "sources": [{ "title": "...", "url": "https://...", "accessed": "2026-09-25" }],
  "i18n": { "hi": { "summary": "...", "bestTime": "...", "tips": ["..."] } }
}
```

`localize(entry, locale)` applies the override and falls back to English field by field, so partial translations are fine.

### Add a place
1. Append to `content/places.json` with the schema above. `type` is one of `ghat | temple | stupa | monastery | church | gurudwara | math | fort | museum | university | heritage`; `faith` uses `hindu | buddhist | jain | sikh | christian | bhakti | secular`.
2. Cite the coordinate source in `sources`; set `coordsVerified: false` if you placed it by locality.
3. Add a photo (see **Photos** below). Without one the card shows its drawn placeholder.
4. To list it under a faith tile, add its id to that faith's `sites` in `content/faiths.json`.
5. **At a glance** (`glance`, shown as icons on the place page): `timings`, `entry`, `duration`, `season` (free text, Hindi overrides under `i18n.hi.glance`), `crowd` ∈ `quiet | moderate | busy | very-busy`, `photography` ∈ `allowed | outside-only | no`, `dress` ∈ `any | modest | covered`, `verified` (true only when timings **and** fee come from the trust/ASI/government) and `sources`. Unverified entries show a "check before you go" note. Cremation ghats and the Vishwanath sanctum are `photography: "no"`. Re-check timings and fees on every review round.

### Add a project
Append to `content/projects.json`: `status` ∈ `completed | under_construction | announced`, `agency`, `timeline`, `sources`, `verified` (false when no official source confirms the status) and `lastVerified` (ISO date). Re-verify statuses periodically; the section shows the newest `lastVerified` as its "last verified" date. Optional `cost` (short, sourced in `sources`, Hindi under `i18n.hi.cost`) shows as a chip and `progress` (0–100 from the latest sourced inspection; 100 when completed) as the thin bar under the name.

### Add a festival / dish / itinerary
Same pattern in `festivals.json` (lunar `when` rule + `months` 1–12), `food.json` (`type` ∈ `breakfast | sweet | drink | street | paan`; optional `price` "₹30–60", `priceBand`, `priceVerified` (true only from the shop's own listing) and `priceSources`), `itineraries.json` (stops with `time`, optional `placeId`, and `marker: "sunrise" | "sunset"`).

### Photos
Photos are self-hosted; nothing is hotlinked. Each one is keyed `group/id` (`places/assi-ghat`, `festivals/chhath`, `food/lassi`, `projects/ganga-cruise`, `scenes/dawn`, `hero/hero`).

1. **Your own photo:** put it at `raw/<group>/<id>.jpg` (or .png/.webp). It overrides any Commons pick and needs no credit line.
2. **Wikimedia Commons:** `node scripts/fetch-images.mjs [group]` collects licence-filtered candidates (CC0, CC BY, CC BY-SA, public domain) with review thumbnails in `scripts/.images/`. Check each file's title, description, categories and location on Commons, then add `{ key, title, alt: { en, hi } }` to `scripts/image-picks.json`. Unsplash and Pexels are skipped: no API keys were set when this was built, so those providers are not implemented yet.
3. Regional alt text lives in `content/i18n/alt-<locale>.json` (`{ "group/id": "…" }`).
3a. **Galleries:** extra photos for a page use the key `group/id#2`, `#3`, … (files are written as `id-2-<width>.<ext>`). `getGallery("places/<id>", locale)` returns the main photo followed by the extras; the place page shows them in a scroll-snap strip with a lightbox, and the image sitemap lists them.
3b. Photos taken (or artworks made) outside Varanasi get `"elsewhere": "photo"` or `"art"` in the pick; the site then shows a localized chip ("Not taken in Varanasi" / "Artwork, not from Varanasi", texts in `content/i18n/photo-notes.json`).
4. `node scripts/optimize-images.mjs` downloads, grades (dark and warm), resizes (cards 480/960 px ≤ 150 KB; scenes 640/960/1600 px ≤ 140 KB; hero 640 px ≤ 200 KB) and writes AVIF + WebP to `public/media/photos/`, plus `content/photos.json` (sizes, blur placeholder, alt text) and `content/credits.json` (title, author, licence, source), which feeds `/<locale>/credits`. Add `--force` to re-encode.

Sensitivity rules for picks: no cremations or bodies at Manikarnika, nothing from inside the Kashi Vishwanath sanctum, no close-ups of identifiable people bathing, praying or at funerals, and the same care for every faith.

### Listing pages, FAQ blocks and the ghats index
- `/places` (every place grouped by type), `/ghats` (13 ghat pages + the ordered index of all 84 ghats from `content/ghats-list.json`), `/temples`, `/festivals`, `/projects`, `/food` and `/map` (every pin plus a distance table). Their `<title>`s are keyword-led strings under `meta.*Title`; the H1s stay the shorter `places.*Title`.
- Each place listing ends with a FAQ block from `content/faqs.json` (English + Hindi; other locales show English) rendered as `<details>` plus FAQPage JSON-LD (`components/pages/ListingFaq.tsx`). Keep the answers in step with the `glance` data they quote.

### Detail pages and SEO
- Every place, festival, project and itinerary has a page in all 13 locales: `/[locale]/places/<id>`, `/festivals/<id>`, `/projects/<id>`, `/itineraries/<n>-day`, generated statically from the JSON (`app/[locale]/*/[id]/page.tsx`, helpers in `lib/pages.ts`). Home cards and the place modal link to them; a plain click on a place card still opens the quick view.
- "How to reach" on place/project pages is computed from the coordinates (straight-line distance to Varanasi Junction, the airport and Godowlia) plus Google Maps / OpenStreetMap links; festival pages link their venues (`placeIds` in festivals.json).
- Festival dates live in `content/festival-dates.json` as `{ id: { "2026": {…}, "2027": {…} } }`, each with `verified`, `note` and `sources`. See **Festival dates** below.
- `app/sitemap.ts` lists every page × locale with hreflang alternates (x-default → English); `/sitemap-images.xml` lists each page's photos. Both are in robots.txt.
- `node scripts/check-seo.mjs` (after a build) checks titles, descriptions, canonicals, hreflang and JSON-LD (Google's Event and BreadcrumbList rules) on every prerendered page.
- `npm run build` first runs `scripts/heading-font/check.mjs`, which fails if a heading/name character is missing from the Tiro subset.

### Festival dates (next occurrence)
Pages always feature a festival's **next** occurrence, computed at build time (`lib/festivalDates.ts`, build date in `<meta name="build-date">`): the next verified date (or "On now" while it runs), else "Next: expected <month> <year> — date not yet announced" from an unverified entry or the festival's usual months. The last verified occurrence shows smaller as "Last held". Titles name a year and Event JSON-LD is emitted only for the verified next occurrence. Home festival cards are sorted by what comes next; the first is badged "Coming up next". `node scripts/check-seo.mjs` fails if any featured date is before the build date.

To keep this current without manual edits the site rebuilds weekly: `worker.js` (the Worker entry, wrapping OpenNext's) has a `scheduled` handler, and `wrangler.jsonc` sets `triggers.crons` to Mondays 00:30 UTC. The handler POSTs to a Workers Builds **Deploy Hook**. One-time setup:
1. Connect the repo in Workers Builds if it is not already (Workers & Pages → kashidwar → Settings → Builds: branch `redesign`, build command `npm run cf:build`, deploy command `npx opennextjs-cloudflare deploy`).
2. Settings → Builds → Deploy Hooks → create a hook for `redesign`.
3. `npx wrangler secret put DEPLOY_HOOK_URL` and paste the hook URL. Until then the cron logs a warning and does nothing.

Each year, add the next year's dates (with sources) to `content/festival-dates.json`; anything missing falls back to "expected <month>".

### Old-site URLs
The previous kashidwar.com (Astro, kept as the tag `legacy-astro-site`) used `/ghats/<slug>/`, `/mandir/<slug>/`, `/khana/`, `/map/`, `/tips/`, `/contact/`, `/privacy/`. `next.config.ts` (`LEGACY`) redirects each permanently (308) to its `/en` page, or to the places explorer with a filter (`/en#places/ghats`) when no page exists. Add a line there if Search Console shows another old URL with impressions (`scripts/gsc-report.py`).

### Indexing a locale
Only the locales in `INDEXED_LOCALES` (`lib/seo.ts`; all 13 since 6 Nov 2026, hi and en only before) are indexable. Pages in a locale left out carry `<meta name="robots" content="noindex, follow">`, have no hreflang links, and are left out of `sitemap.xml` and `sitemap-images.xml`; hreflang is exchanged only between indexed locales, with x-default → `/en`.

To index a regional locale after a native speaker has reviewed it:
1. Work through its rows in TRANSLATION_REVIEW.md (UI strings in `messages/<locale>.json`, prose in `content/i18n/<locale>.json` + `node scripts/merge-i18n.mjs`, alt text in `content/i18n/alt-<locale>.json` + `node scripts/optimize-images.mjs`).
2. Add the code to `INDEXED_LOCALES` in `lib/seo.ts`. Nothing else changes: robots, hreflang and both sitemaps follow the list.
3. `npm run build && node scripts/check-seo.mjs`, then deploy, and submit the sitemap again in Search Console.

### Rendering model (performance)
- Text-only sections are server components wrapped in `components/ui/Static.tsx`: their HTML is server-rendered, but React does not hydrate it (an empty `dangerouslySetInnerHTML` on the client keeps the server's children). Only islands hydrate: the 3D hero, the Day-in-Kashi scroller, the places explorer (filters, modal, map; the cards themselves are static and filtered via `hidden`), itinerary tabs, aarti flame animation, header menus, section dots and the sound toggle.
- Never put an interactive component inside `<Static>`: it would render but never hydrate.
- Scroll reveals (`Reveal`, `StaggerCards`, `TextReveal`, `RippleWipe`) only write data attributes; `components/motion/RevealController.tsx` animates them with IntersectionObservers.
- Devanagari display face: `lib/fonts/tiro-devanagari-headings.woff2` is Tiro Devanagari Hindi subset to the glyphs the display text uses (about 20 KB), preloaded. After changing headings, names, verses or switcher labels, rebuild it with the steps at the top of `scripts/heading-font/crawl-corpus.mjs`.

### Add a language
1. Add the code to `locales` and its metadata (`nativeName`, `sample`, `script`, `bcp47`) to `LOCALES` in `lib/i18n/locales.ts`.
2. If it is a new script, add its Noto face in `lib/fonts.ts` (`preload: false`) and map it in `regionalByScript`.
3. Create `messages/<code>.json` by copying `messages/en.json` and translating every value (keep keys). Missing keys fall back to English at runtime, but the parity check in this repo's history (`node -e` snippet in PROGRESS.md Phase 7) will tell you what is missing.
4. Optionally add `content/i18n/entries/<code>.json` (same shape as the other locales) and `og-<code>.png` in `public/media/og/` (see `scratchpad` note in PROGRESS.md for the generator).
5. `npm run build` prerenders the new locale; the switcher, sitemap and hreflang pick it up automatically.

## How the page loads
Every section's text is server-rendered into the initial HTML (search engines, social previews and AI crawlers need no JavaScript to read it). Only visual heavyweights load on approach: the Leaflet map, the Aarti lamps, the 3D hero (capable desktops only) and the place modal (on open). Section data is prepared on the server in `lib/sectionProps.ts` and rendered by small client list components so filtering, tabs and animations work without duplicating markup in the hydration payload. Lighthouse mobile: 90–94.

## Design rules that the code enforces
- Tokens are CSS variables in `app/globals.css` (`--kashi-*`), exposed to Tailwind via `@theme inline`. Gold is glow, not fill.
- Every animation respects `prefers-reduced-motion`; GSAP/Lenis load lazily and never touch the first paint.
- 3D only in the hero, only on capable desktops (`lib/device.ts`); mobile gets the SVG fallback.
- Faiths are presented equally and ordered by arrival in Kashi.

## Deploy — Cloudflare Workers (OpenNext)

The site runs on Cloudflare Workers through `@opennextjs/cloudflare`. Every page, the sitemap, robots and the OpenGraph images are prerendered at build time and served as static assets; the Worker only runs the locale redirect proxy and the 404/error fallbacks. Config: `wrangler.jsonc` (worker `kashidwar`, `nodejs_compat`, assets binding, vars), `open-next.config.ts`, `image-loader.ts`.

```bash
npm run preview   # build with OpenNext and serve on the local Workers runtime (wrangler dev)
npm run deploy    # build and deploy with your own Cloudflare login (npx wrangler login)
npm run cf:build  # build only → .open-next/
```

`scripts/cf-build.mjs` reads `vars` from `wrangler.jsonc` and exposes them to `next build`, because `NEXT_PUBLIC_*` values are inlined into the prerendered pages. A variable already set in the environment (for example by Workers Builds) wins.

### Workers Builds (deploy from GitHub)
In the Cloudflare dashboard → Workers & Pages → the `kashidwar` Worker → Settings → Builds, connect `sandeep1806/kashidwar` and use:

| Setting | Value |
|---|---|
| Production branch | `redesign` (the only branch). The older Astro site is the tag `legacy-astro-site`; its `master` branch was deleted on 4 Nov 2026 |
| Build command | `npm run cf:build` |
| Deploy command | `npx opennextjs-cloudflare deploy` |
| Root directory | `/` |
| Build variable | `NEXT_PUBLIC_SITE_URL=https://kashidwar.com` |
| Node version | 22 (`.node-version`) |

Preview deployments of non-production branches get a `*.workers.dev` URL; their canonical tags still point at kashidwar.com, which is what you want for search engines.

### Domain cut-over (kashidwar.com currently serves the older site)
1. `redesign` has no history in common with the old site (tag `legacy-astro-site`, formerly branch `master`); this is a fresh project, not a change to it. Workers Builds' production branch is `redesign`. Never merge the tag in with `--allow-unrelated-histories`; check it out (`git checkout legacy-astro-site`) if you need the old code.
2. Check the deployment on its `workers.dev` URL: `/hi`, `/en`, `/ta`, `/sitemap.xml`, `/robots.txt`, a wrong path for the 404.
3. In the Worker → Settings → Domains & Routes, add the custom domain `kashidwar.com` (and `www.kashidwar.com`, redirected to the apex). Cloudflare updates DNS automatically when the zone is on the same account.
4. Remove or disable whatever currently serves the old site on that hostname (its Pages project / Worker route) so the new Worker takes the hostname.
5. Confirm `https://kashidwar.com/` redirects to `/hi`, that `<link rel="canonical">` and the sitemap use `https://kashidwar.com`, and resubmit the sitemap in Google Search Console and Bing Webmaster Tools.
6. Optional: enable Cloudflare Images on the zone and set `NEXT_PUBLIC_IMAGE_OPTIMIZATION=on` for resized AVIF/WebP photos.

## Owner placeholders (fill in)
- `lib/site.ts` → `CONTACT_EMAIL` (shown on /about#contact and in Organization JSON-LD). Currently `contact@kashidwar.com`: either create it (Cloudflare → kashidwar.com → Email → Email Routing → add `contact@` forwarding to your inbox) or replace it.
- `lib/site.ts` → `SOCIAL_PROFILES`: add the full URLs of the site's official profiles; they become `Organization.sameAs`.

## Guides
Researched articles live in `content/guides/<slug>.json` (English + Hindi; other locales show English with a note) and are registered in `lib/guides.ts`. Each section cites sources by index and can be flagged `"unconfirmed": true` (shown as "Not officially confirmed"). `related` links them to places/festivals/projects/itineraries, which link back automatically. Bump `updated` whenever a fact changes. After adding Hindi headings, rebuild the heading-font subset (steps at the top of `scripts/heading-font/crawl-corpus.mjs`).

## Search Console report
`scripts/gsc-report.py` prints what Google Search Console knows about kashidwar.com: submitted sitemaps and their status, search performance for the last 28 days (totals, countries, pages, queries, per-locale), and URL Inspection for the home pages and a sample of sitemap URLs. Read-only; it uses a Google service account:

```bash
pip install google-api-python-client google-auth requests
GSC_CREDENTIALS=/path/to/service-account.json python3 scripts/gsc-report.py --days 28 --inspect 10
```

The service account's `client_email` must be added once as a user on the property (Search Console → kashidwar.com → Settings → Users and permissions → Add user, permission Full). It uses `sc-domain:kashidwar.com` when the account can see it, else the URL-prefix property `https://kashidwar.com/` (the one shared today); `GSC_SITE` overrides both. Keep the key file outside the repository.

It also lists **CTR opportunities**: query→page pairs at positions 3–20 whose CTR is under half of what that position usually gets, the first candidates for a clearer title or description. `--rows 25` lengthens the lists; `--page air-show` limits everything to matching URLs. The audit and baseline of 25 Oct 2026 are in `docs/SEO-AUDIT-2026-10.md`.

## Analytics
Two sources. **Cloudflare Web Analytics** (cookieless, edge-injected beacon, no code) and **Google Analytics 4** (`G-G6VN84753L`, re-enabled 2026-10-11 by the owner). GA loads from `components/ui/Analytics.tsx` only after the window `load` event and the next idle period, so it stays off the paint path; the ID comes from `NEXT_PUBLIC_GA_ID` in `wrangler.jsonc` → `vars` (empty disables it; dev builds never load it). GA sets cookies; the site shows no consent banner (owner's decision). Search Console is read with `scripts/gsc-report.py`.

Cloudflare Web Analytics setup, if it ever needs redoing: dashboard → **Analytics & Logs → Web Analytics → Add a site**, choose kashidwar.com, automatic setup.
If you ever turn the proxy off, switch to the manual JS snippet and add its `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "…"}'>` to `app/[locale]/layout.tsx`.

## Content review (AI, on the maintainer's machine)
Site facts are re-checked by the local Claude Code CLI on the maintainer's machine; GitHub
runs CI on the resulting pull request, the script merges it when CI is green, and GitHub deploys
the merge without waiting for approval (only content files can change). No Anthropic key is stored
on GitHub (the GitHub-hosted review was removed on 2026-10-23: the Claude Code GitHub Action's
usage was not covered by the account's promotional credits, while the CLI's is).

```bash
scripts/content-review.sh              # today's rotation
scripts/content-review.sh guides       # one focus: projects | festivals | guides | developments | places
scripts/content-review.sh places 2     # places, quarter 2 of the A–Z list (1–4)
scripts/content-review.sh full         # deep review (Opus)
DRY_RUN=1 scripts/content-review.sh    # review + diff, no branch, push or PR
NO_MERGE=1 scripts/content-review.sh   # open the PR but leave it for a hand merge
FORCE=1 scripts/content-review.sh      # run even if today's review already ran
```

| When (IST weekday) | Focus | Model | Caps |
|---|---|---|---|
| first Monday of the month | full: projects, festivals, guides, developments, links, photos | `claude-opus-5-5` | 150 turns |
| other Mondays | festivals + dates | `claude-sonnet-5` | 80 turns |
| Tuesday–Friday | places, one quarter of the A–Z list a day (all places weekly): timings, fees, online/counter tickets (`glance.booking`), closures and rule changes, source links | `claude-sonnet-5` | 80 turns |
| Saturday | guides' volatile facts (darshan/aarti timings, Sugam fee, ropeway and Sarnath fares and hours) | `claude-sonnet-5` | 80 turns |
| Sunday | new developments + projects + broken links + photo candidates | `claude-sonnet-5` | 80 turns |

A run that changes no content opens no pull request; its report stays in `~/.local/state/kashidwar-review/`.

**Search Console keyword pass.** Before the agent starts, the script writes a 28-day Search
Console snapshot for that day's pages to `.review-tmp/gsc.json` (`scripts/gsc-snapshot.py`):
top queries per page, low-CTR opportunities, sudden drops, and queries two pages compete for.
The agent's first step (brief, step 0) rewrites up to five titles, descriptions or FAQs to match
what people really search, and reports them in the pull request. Set it up once:

```bash
printf 'GSC_CREDENTIALS=%s\nGSC_SITE=https://kashidwar.com/\n' /path/to/service-account.json > ~/.local/state/kashidwar-review/gsc.env
```

The key stays with the script (the agent only sees the snapshot). The Google client libraries
are installed into `~/.local/state/kashidwar-review/venv` on first use. Without `gsc.env` the
review runs as before and skips the step.
A run that changes content opens one pull request, waits for CI (build, lint, SEO checks) and
merges it; the merge deploys the site (no approval step for content-review merges, see
`deploy.yml`). If CI fails, the pull request stays open and the run reports the failure.

No dollar cap by default; set `REVIEW_MAX_BUDGET=<usd>` for one. Override the model or turn
limit with `REVIEW_MODEL`, `REVIEW_MAX_TURNS`.

**Every run** also looks for big upcoming events in the next six weeks (air shows, VIP visits,
large festivals, sports, openings) and writes a full guide for each — dates, where to watch,
passes and fake-pass warnings, traffic, FAQ — in all 13 languages, and turns finished events
into a sourced "what happened" record. Guides with an `event` show "Upcoming / On now / Took
place" automatically and carry Event structured data until they end.

**Schedule.** A scheduled task in the Claude desktop app runs `scripts/content-review.sh` every
morning at 05:00 (it catches up if the machine was off). Change or pause it in the app's scheduled
tasks. The script does nothing if that day's review already ran (merged, or found no changes) or its
branch still exists on GitHub, and only one review runs at a time.

**What it does.** Creates a throwaway git worktree of `origin/redesign` (your own checkout is not
touched), runs `claude -p` with the brief [`.claude/content-review.md`](.claude/content-review.md)
— edit that file to change what is checked — using project settings only, no MCP servers and a
tool allow-list (no git commit/push, `gh`, `npm` or `rm` for the agent). Then the script removes
stray scratch files, aborts if anything outside `content/*.json`, `content/guides/*.json` or
`TRANSLATION_REVIEW.md` changed or a JSON file is invalid, appends the run (model, turns, cost)
to `content/review-log.json`, commits to `content-review/<date>-<focus>`, pushes, and opens one
pull request "Daily|Monthly content review <date>" whose body is the agent's summary table plus
the run's cost. The pull request also lists any regional text that has fallen behind English
(`python3 scripts/stale-i18n.py`, from git history: entries, guide parts and visitor sections whose
English changed after they were translated) — the cue to ask for a regional catch-up pass. Logs and the raw Claude output are kept in `~/.local/state/kashidwar-review/`.

**On GitHub:** CI (`.github/workflows/ci.yml`: build with the heading-font gate, lint,
`check-seo`) runs on the pull request; review and merge it by hand; merging deploys.

## Deploy from GitHub
Workers Builds is not connected to this repository, so `.github/workflows/deploy.yml` deploys:
on every push to `redesign` (including merged content-review PRs), every Monday 06:00 IST
(a rebuild so "next festival" dates roll forward — this replaces the Workers Builds deploy hook
described above), and on demand (Actions → Deploy → Run workflow). Pushes and manual runs wait
for the owner's approval in the `production` environment; the Monday rebuild uses
`production-scheduled` (no reviewer, `redesign` only) because it redeploys code that was already
approved, so it never sits waiting. Until its secrets exist it
logs a warning and skips. A manual run with **check_only** ticked only verifies the Cloudflare
credentials (`wrangler whoami`, `wrangler deployments list`) and deploys nothing:
`gh workflow run deploy.yml --ref redesign -f check_only=true`.

**Repository secrets to add** (Settings → Secrets and variables → Actions → New repository secret,
or `gh secret set NAME`):
| Secret | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Cloudflare → My Profile → API Tokens → Create token → template **Edit Cloudflare Workers** (account: yours; zone: kashidwar.com). |
| `CLOUDFLARE_ACCOUNT_ID` | The account ID shown by `npx wrangler whoami` (or the dashboard's Workers overview). |
