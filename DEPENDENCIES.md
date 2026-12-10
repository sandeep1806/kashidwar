# DEPENDENCIES.md

Resolved on **2026-09-24** (Phase 1). Policy: CLAUDE.md → Dependency policy.
Runtime: Node v22.20.0 · npm 11.20.0. Re-run `npm outdated` + `npm audit` at the start of every phase.

## Runtime dependencies

| Package | Version | Peer range checked | Notes |
|---|---|---|---|
| next | 16.4.6 | react ^19 | App Router, Turbopack default. Middleware is now `proxy.ts`. 16.4.4 → 16.4.6 on 2026-11-23 (security patch, see below). |
| react / react-dom | 19.3.0 | — | Bumped from scaffolded 19.2.8 (minor; allowed by every peer below). |
| gsap | 3.15.0 | none | SplitText / ScrollTrigger ship free in 3.13+ via `gsap/all`. |
| lenis | 1.3.26 | react >=17 | `dev` tag is 2.0.0-dev.5 → skipped (prerelease). |
| motion | 13.4.3 | react ^18 \|\| ^19 | `framer-motion` 13.4.3 is now an alias of `motion`; installed `motion`. |
| three | 0.186.1 | none | |
| @react-three/fiber | 9.8.0 | react >=19 <19.4, three >=0.156 | 10.x exists only as alpha/canary → skipped. |
| @react-three/drei | 10.7.8 | react ^19, three >=0.159, fiber ^9 | 11.x alpha → skipped. Compatible with fiber 9 + three 0.186. |
| next-intl | 4.14.7 | next ^16, react ^19 | `createMiddleware` works as Next 16 `proxy`. |
| leaflet | 1.9.4 | none | 2.0.0 is alpha → skipped. |
| react-leaflet | 5.0.0 | leaflet ^1.9, react ^19 | |

## Dev dependencies

| Package | Version | Notes |
|---|---|---|
| typescript | 5.9.3 | 7.0.2 is latest but typescript-eslint peers `<6.1.0`; kept 5.9. |
| eslint | 9.39.5 | Tried 10.11.0: `eslint-config-next`'s bundled `eslint-plugin-react` crashes (`getFilename is not a function`). Reverted to 9. |
| eslint-config-next | 16.4.6 | Kept in step with `next`. |
| tailwindcss / @tailwindcss/postcss | 4.3.3 | Tailwind **v4** → CSS-first `@theme` in `app/globals.css`, no `tailwind.config.js`. |
| @types/leaflet | 1.9.22 | |
| @types/three | 0.186.0 | Matches three 0.186. Not in CLAUDE.md's list; added because `three` ships no types. |
| @types/node | 22.20.4 | Pinned to Node 22 line to match the runtime (latest is 26). |
| @types/react / @types/react-dom | 19.3.0 | |

## Checks

- `npm audit` — 0 vulnerabilities (2026-09-24).
- `npm outdated` after resolution — only `typescript` (7.x) and `@types/node` (26.x), both intentionally held.

## Phase 2 check · 2026-09-24
- `npm outdated`: unchanged (typescript 7.x and @types/node 26.x intentionally held). `npm audit`: 0 vulnerabilities.
- No new project dependencies. Lighthouse 13.5.0 and puppeteer-core were installed in the session scratchpad (not in `package.json`) for verification.
- `@react-three/fiber` 9.8.0 logs `THREE.Clock … deprecated` against three 0.186; upstream issue, harmless.

## Phase 9 check · 2026-09-25
- `npm outdated`: `@react-three/fiber` 9.8.0 → **9.8.1** (patch, applied). Held on purpose: `typescript` 5.9.3 (7.x excluded by typescript-eslint peer range), `eslint` 9.39.5 (10.x breaks eslint-config-next's bundled react plugin), `@types/node` 22.x (matches the Node 22 runtime).
- `npm audit`: 0 vulnerabilities.
- Verification tooling used from the session scratchpad only (not in package.json): Lighthouse 13.5.0, puppeteer-core driving system Chrome 154, Vercel CLI 60 via npx.

## Phase 9.2 · 2026-09-25 — Cloudflare Workers
| Package | Version | Peer range checked | Notes |
|---|---|---|---|
| @opennextjs/cloudflare | 1.20.15 | next `>=15.5.28<16 \|\| >=16.4.1` ✓ (16.4.4), wrangler ^4.148 | OpenNext adapter; `opennextjs-cloudflare build/preview/deploy` |
| wrangler (dev) | 4.156.2 | — | local Workers runtime for `npm run preview`, deploys |
- `npm audit`: 0 vulnerabilities after install.

## Deliberately not installed
- `@react-three/postprocessing` — bloom is faked with additive billboards (see PROGRESS.md Phase 2).

- No marker-cluster plugin yet. DESIGN.md asks for clustering at low zoom; Phase 4 will either implement a small grid cluster in-house or ask before adding `leaflet.markercluster`.
- No Lottie runtime yet. If Phase 2's mobile hero fallback needs Lottie, it will be raised then; a static image/video fallback needs nothing extra.

## 2026-10-07 — Dependabot
- `wrangler` 4.140.0 → **4.146.0** (dev; Dependabot PR #13), pulling `undici` ≥ 7.29.1 and clearing the ten undici advisories GitHub had open against the lockfile. `npm run build`, `npm run lint` and the deploy passed on the bumped version.
- `sharp` 0.35.4 → **0.35.5** (dev; GHSA-wq5f-xc86-pv6w, librsvg) and `source-map-js` 1.2.1 → **1.2.2** (transitive via postcss; event-loop DoS). `overrides.sharp = "^0.35.5"` in package.json forces miniflare's nested copy onto the patched release too.
- Still reported by `npm audit`, deliberately left: `braces` (dev-only, via eslint-config-next → fast-glob; the only "fix" downgrades eslint-config-next to 14.x). `npm run build`, `npm run lint` and the deploy pass.

## 2026-11-03 — Security alerts
- `next` and `eslint-config-next` 16.3.6 → **16.4.4** (GitHub's 4 critical, 4 high and 6 lower Next.js advisories; first patched 16.4.1).
- `@opennextjs/cloudflare` 1.20.6 → **1.20.15** (its peer range now needs next ≥ 16.4.1 and wrangler ^4.148; pulls `express` 5.3 / `body-parser` 2.4.0) and `wrangler` 4.146.0 → **4.156.2** (pulls `undici` 7.30.1, clearing the 8 undici advisories).
- `npm update` within ranges: next-intl 4.14.9, react/react-dom 19.3.1, drei 10.7.9, fiber 9.8.2, tailwind 4.3.4, lenis 1.3.27, motion 13.5.1.
- Still reported by `npm audit`, deliberately left: `minimatch` / `glob` (build- and lint-time only, via eslint plugins and OpenNext's bundler; the only offered fixes are breaking downgrades). Build, lint, tsc, check-seo, check-i18n, the OpenNext Worker build and a local `wrangler dev` smoke test pass.
- Follow-up: `overrides["@node-minify/core"].glob = "^10.5.0"` lifts OpenNext's bundler copy of `glob` off 10.3.3 (GHSA high, `glob` ≥ 10.2 < 10.5). The remaining moderate `glob`/`minimatch` reports are lint-time (eslint plugins on minimatch 3) and wait on upstream releases.

## 2026-11-04 — Dependabot alerts dismissed
- #69 `glob` (moderate, AbortSignal bypass; fixed in 14.0.2) and #70 `minimatch` (moderate, globparts DoS; fixed in 11.0.1) dismissed on GitHub as *tolerable risk*, leaving no open alerts.
- Why: both are build/lint-time only. `glob` 10.5 comes from `@opennextjs/aws` → `@node-minify/core` (the build minifier); `minimatch` 3/9/10 from `eslint`, `typescript-eslint` and `@node-minify/core`. Neither is in the deployed Worker, and the inputs are the repo's own files and config. The patched releases are new majors that eslint 9 and node-minify 9 do not support, so an override would break the build or lint.
- Re-check when `@opennextjs/cloudflare`, `eslint` or `typescript-eslint` move to `glob` ≥ 14.0.2 / `minimatch` ≥ 11.0.1 (`npm ls glob minimatch`); then drop the `@node-minify/core` glob override and reopen the alerts if they are still flagged.

## Security patch · 2026-11-23
- `next` and `eslint-config-next` 16.4.4 → **16.4.6** (`latest` dist-tag; stable, not a prerelease). The local build had stopped with Next's "known security vulnerability" notice, and `npm audit` listed 6 moderate Next.js advisories (`use cache` / `unstable_cache` cache leaks, image optimizer SVG bypass, Edge HttpOnly cookie header, response injection when forwarding fetched responses); all are cleared on 16.4.6.
- Peers checked: next 16.4.6 needs react ^18.2 || ^19 (installed 19.3.1); `@opennextjs/cloudflare` 1.20.15 accepts next >=16.4.1; `next-intl` 4.14.9 accepts next ^16.
- Still reported by `npm audit --omit=dev`: 5 moderate findings in build-time tooling (`glob` / `minimatch` via `@opennextjs/aws` → `@node-minify/core`). npm's only "fix" is downgrading `@opennextjs/cloudflare` to 0.3.0, a breaking change, so they are left until OpenNext updates those dependencies.
- `npm outdated` (not changed in this patch): @opennextjs/cloudflare 1.20.18, next-intl 4.15.3, tailwindcss / @tailwindcss/postcss 4.3.5, gsap 3.15.1, wrangler 4.166.0 (minor/patch); typescript 7, eslint 10, motion 14, three 0.187 and @types/node 26 stay held for the reasons above.

## 2026-12-08 — Dependabot alerts
- Cleared GitHub's 7 open alerts (1 critical, 1 high, 5 moderate). All were transitive; `package.json` versions are unchanged.
- `npm audit fix` refreshed the lockfile within existing ranges: `wrangler` 4.156.2 → **4.171.1** (pulls miniflare 5.20261203.0 and `ws` **8.23.1**; GHSA-37g9-w4hg-h9qr, high) and `@opennextjs/cloudflare` 1.20.15 → **1.20.20** (pulls `glob` **14.0.8** and `minimatch` **11.0.11**; GHSA-3g3m-2fjr-6pw4, GHSA-qxr8-q827-836c, GHSA-c859-jr93-m5j4, GHSA-g3hv-75wg-m249). Peers checked: OpenNext 1.20.20 needs next ≥16.4.5 (16.4.6 installed) and wrangler ^4.148.
- New overrides: `cross-spawn` **^7.1.2** (`7x` dist-tag; eslint and drei → cross-env pinned 7.0.6; GHSA-ghv9-86vm-4v8m, critical, Windows-only) and `@node-minify/terser` → `terser` **^5.51.4** (node-minify 10.5.0 pins 5.46.0; GHSA-6jpm-p5cq-9q44).
- Removed `overrides["@node-minify/core"].glob = "^10.5.0"`: node-minify 10.5.0 no longer depends on glob, and keeping it could pin a vulnerable glob 10 again.
- After the change, `npm audit` reports 0 vulnerabilities. Build, lint, `cf:build` (the OpenNext Worker build) and check-seo pass.
- `npm outdated`, not changed here: next / eslint-config-next 16.5.1, next-intl 4.16.4, gsap 3.15.1, lenis 1.3.30, tailwind 4.3.5, sharp 0.35.6 (minor/patch). Majors still held: typescript 7, eslint 10, motion 15, three 0.187.

## 2026-12-08 — Outdated packages
- `next` and `eslint-config-next` 16.4.6 → **16.5.1** (exact pins kept). Peers: react ^19 (19.3.x installed); `@opennextjs/cloudflare` 1.20.20 accepts next ≥16.4.5; `next-intl` accepts next ^16.
- `next-intl` 4.14.9 → **4.16.4**, `gsap` 3.15.0 → **3.15.1**, `lenis` 1.3.27 → **1.3.30**, `tailwindcss` / `@tailwindcss/postcss` 4.3.4 → **4.3.5**, `sharp` 0.35.5 → **0.35.6** (direct dependency and `overrides.sharp` both moved to ^0.35.6, since npm refuses a mismatch), `@types/react` 19.3.3, `@types/leaflet` 1.9.23, `@types/node` 22.20.7 (stays on the Node 22 line).
- `three` and `@types/three` 0.186 → **0.187.0**. drei 10.7.9 needs three ≥0.159 and fiber 9.8.2 needs ≥0.156. The hero still renders its R3F canvas (`?hero=full`). The `THREE.Clock` deprecation warning from fiber is unchanged.
- `motion` 13.5.1 → **15.0.1**. 14.0 only removed internal APIs. 15.0 writes SVG values as styles, applies `inert` to exiting `AnimatePresence` children and renders opacity 0 as 0.001 on mount. The site uses only `motion`, `AnimatePresence` and `useReducedMotion`, from one file. Peers: react ^18 || ^19.
- Still held: `typescript` 7 (eslint-config-next 16.5.1 and typescript-eslint 8.75 need typescript <6.1), `eslint` 10 (eslint-plugin-react 7.37.5, eslint-plugin-import and jsx-a11y, all pulled in by eslint-config-next, support eslint ≤9), and `@types/node` 26 (the runtime is Node 22, per `.node-version`).
- tsc, build, lint, `cf:build`, check-seo and check-i18n pass. `npm audit` reports 0 vulnerabilities. A local `next start` smoke test showed the hero canvas, scroll sections and no new console errors.
