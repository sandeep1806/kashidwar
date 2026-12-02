#!/usr/bin/env node
// Writes lib/lastmod.generated.json: the date each page last really changed, per locale, for
// the sitemap's <lastmod>. Without it every URL carried the build time, so all ~1,800 URLs
// "changed" on every deploy and Google learns to ignore the field (and with it the signal to
// recrawl the regional pages it last saw while they were still noindex).
//
// Dates come from committed git history (committer date of the commit that changed the
// value), per entry rather than per file:
//   places/festivals/projects/itineraries   content/<kind>.json entry (English + shared fields),
//                                           its i18n.hi (Hindi), content/festival-dates.json,
//                                           content/details/<locale>.json sections,
//                                           content/i18n/entries/<locale>.json (regional text)
//   guides and blog posts                   the article's `updated` date; regional also
//                                           content/guides/i18n/<locale>.json[slug]
//   listings and home                       the newest page they list
// Regional pages never date before REGIONAL_INDEXED (lib/seo.ts: all 13 locales indexable),
// because that is when they lost `noindex`. Design-only commits do not count as changes.
//
// Needs full history: CI checks out with fetch-depth 0. In a shallow clone every value would
// date to the one commit, so the script writes an empty map (the sitemap then falls back to
// the build date, as before) and warns. Runs before `next dev` and `next build`; git-ignored.
import { execFileSync, spawn } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const OUT = join(root, "lib/lastmod.generated.json");
const LOCALES = ["hi", "en", "ta", "te", "kn", "ml", "bn", "or", "as", "mr", "gu", "pa", "sa"];
const REGIONAL = LOCALES.filter((l) => l !== "hi" && l !== "en");
const KINDS = ["places", "festivals", "projects", "itineraries"];
/** Commit 36b0637 (6 Nov 2026): every locale indexable. */
const REGIONAL_INDEXED = "2026-11-06T04:44:24.000Z";

const git = (...args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
const iso = (d) => (d ? new Date(d.length === 10 ? `${d}T00:00:00Z` : d).toISOString() : undefined);
const max = (...ds) => ds.filter(Boolean).reduce((a, b) => (a === undefined || b > a ? b : a), undefined);
const readJson = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));

let shallow = true;
try {
  shallow = git("rev-parse", "--is-shallow-repository").trim() !== "false";
} catch {
  /* not a git checkout */
}
if (shallow) {
  writeFileSync(OUT, "{}\n");
  console.warn("[lastmod] shallow or missing git history: wrote an empty map, the sitemap will use the build date (check out with fetch-depth: 0)");
  process.exit(0);
}

/** One `git cat-file --batch` process for every historical file version. */
async function blobs(specs) {
  if (!specs.length) return [];
  const p = spawn("git", ["-C", root, "cat-file", "--batch"]);
  const chunks = [];
  p.stdout.on("data", (c) => chunks.push(c));
  p.stdin.end(specs.join("\n") + "\n");
  await new Promise((res, rej) => (p.on("close", res), p.on("error", rej)));
  const buf = Buffer.concat(chunks);
  const out = [];
  let i = 0;
  for (let n = 0; n < specs.length; n++) {
    const nl = buf.indexOf(10, i);
    const header = buf.toString("utf8", i, nl).split(" ");
    if (header[1] === "missing") {
      out.push(null);
      i = nl + 1;
      continue;
    }
    const size = Number(header[2]);
    out.push(buf.toString("utf8", nl + 1, nl + 1 + size));
    i = nl + 1 + size + 1;
  }
  return out;
}

/**
 * For one file: {key: ISO date of the commit where keysOf(json)[key] last changed}.
 * Keys absent from the current version are dropped.
 */
async function lastChanged(path, keysOf) {
  const log = git("log", "--reverse", "--format=%H %cI", "--", path).trim();
  if (!log) return {};
  const commits = log.split("\n").map((l) => l.split(" "));
  const texts = await blobs(commits.map(([h]) => `${h}:${path}`));
  const last = {};
  let prev = {};
  commits.forEach(([, date], n) => {
    let cur = {};
    try {
      cur = texts[n] ? keysOf(JSON.parse(texts[n])) : {};
    } catch {
      cur = prev; // an unparsable intermediate version changes nothing
    }
    for (const [k, v] of Object.entries(cur)) if (prev[k] !== v) last[k] = iso(date);
    for (const k of Object.keys(last)) if (!(k in cur)) delete last[k];
    prev = cur;
  });
  return last;
}

const S = (v) => JSON.stringify(v ?? null);
const byId = (arr, f) => Object.fromEntries((Array.isArray(arr) ? arr : []).filter((e) => e && e.id).map((e) => [e.id, f(e)]));
const nested = (t) => {
  const o = {};
  for (const [kind, ents] of Object.entries(t || {})) {
    if (ents && typeof ents === "object" && !Array.isArray(ents)) for (const [id, v] of Object.entries(ents)) o[`${kind}/${id}`] = S(v);
  }
  return o;
};

// English + shared fields, and Hindi, per entry.
const enDate = {}, hiDate = {};
for (const kind of [...KINDS, "food"]) {
  Object.assign(enDate, Object.fromEntries(Object.entries(await lastChanged(`content/${kind}.json`, (a) => byId(a, (e) => S({ ...e, i18n: undefined })))).map(([id, d]) => [`${kind}/${id}`, d])));
  Object.assign(hiDate, Object.fromEntries(Object.entries(await lastChanged(`content/${kind}.json`, (a) => byId(a, (e) => S(e.i18n?.hi)))).map(([id, d]) => [`${kind}/${id}`, d])));
}
const festDates = Object.fromEntries(Object.entries(await lastChanged("content/festival-dates.json", (t) => Object.fromEntries(Object.entries(t).map(([id, v]) => [id, S(v)])))).map(([id, d]) => [`festivals/${id}`, d]));
const details = {}, entries = {}, guideTr = {};
for (const l of LOCALES) details[l] = await lastChanged(`content/details/${l}.json`, nested);
for (const l of REGIONAL) {
  entries[l] = await lastChanged(`content/i18n/entries/${l}.json`, nested);
  guideTr[l] = await lastChanged(`content/guides/i18n/${l}.json`, (t) => Object.fromEntries(Object.entries(t).map(([s, v]) => [s, S(v)])));
}
const fileDate = (p) => iso(git("log", "-1", "--format=%cI", "--", p).trim() || undefined);

const localeDate = (l, base, regionalKey, extra) => {
  if (l === "en") return max(base, extra?.en);
  if (l === "hi") return max(base, extra?.hi);
  return max(base, regionalKey, extra?.regional, REGIONAL_INDEXED);
};

/** {path: {locale: ISO date}} */
const out = {};
const put = (path, f) => (out[path] = Object.fromEntries(LOCALES.map((l) => [l, f(l)]).filter(([, d]) => d)));

const itinSlug = Object.fromEntries(readJson("content/itineraries.json").map((it) => [it.id, `${it.days}-day`]));
for (const kind of KINDS) {
  for (const e of readJson(`content/${kind}.json`)) {
    const key = `${kind}/${e.id}`;
    const slug = kind === "itineraries" ? itinSlug[e.id] : e.id;
    const shared = max(enDate[key], festDates[key]);
    put(`/${kind}/${slug}`, (l) =>
      l === "en"
        ? max(shared, details.en[key])
        : l === "hi"
          ? max(shared, hiDate[key], details.hi[key])
          : max(shared, entries[l][key], details[l][key], REGIONAL_INDEXED),
    );
  }
}
const articles = (dir) =>
  readdirSync(join(root, dir))
    .filter((f) => f.endsWith(".json") && f !== "calendar.json")
    .map((f) => readJson(`${dir}/${f}`));
for (const [dir, prefix] of [["content/guides", "/guides"], ["content/blog", "/blog"]]) {
  for (const g of articles(dir)) {
    const d = iso(g.updated || g.published);
    put(`${prefix}/${g.slug}`, (l) => (l === "en" || l === "hi" ? d : max(d, guideTr[l][g.slug], REGIONAL_INDEXED)));
  }
}
const newest = (l, prefix) => max(...Object.entries(out).filter(([p]) => p.startsWith(prefix)).map(([, v]) => v[l]));
const places = readJson("content/places.json");
const typed = (type) => places.filter((p) => p.type === type).map((p) => `/places/${p.id}`);
const newestOf = (l, paths) => max(...paths.map((p) => out[p]?.[l]));
for (const p of ["/places", "/map"]) put(p, (l) => newest(l, "/places/"));
put("/ghats", (l) => newestOf(l, typed("ghat")));
put("/temples", (l) => newestOf(l, typed("temple")));
for (const k of ["festivals", "projects", "itineraries", "guides", "blog"]) put(`/${k}`, (l) => newest(l, `/${k}/`));
put("/food", (l) => localeDate(l, max(...Object.entries(enDate).filter(([k]) => k.startsWith("food/")).map(([, d]) => d)), max(...Object.entries(entries[l] || {}).filter(([k]) => k.startsWith("food/")).map(([, d]) => d)), { hi: max(...Object.entries(hiDate).filter(([k]) => k.startsWith("food/")).map(([, d]) => d)) }));
put("/about", (l) => localeDate(l, fileDate("content/about.json")));
put("/credits", (l) => localeDate(l, fileDate("content/credits.json")));
put("/editorial-policy", (l) => localeDate(l, iso(readJson("content/editorial.json").updated)));
put("/privacy", (l) => localeDate(l, iso(readJson("content/privacy.json").updated)));
put("", (l) => max(...Object.values(out).map((v) => v[l])));

writeFileSync(OUT, JSON.stringify(out) + "\n");
const all = Object.values(out).flatMap((v) => Object.values(v));
console.log(`[lastmod] ${Object.keys(out).length} pages, ${new Set(all.map((d) => d.slice(0, 10))).size} distinct dates`);
