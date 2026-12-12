#!/usr/bin/env node
/**
 * SEO checks over the prerendered HTML in .next/server/app (run after `next build`):
 *   - every page: <title>, meta description, self canonical
 *   - indexed locales (lib/seo.ts INDEXED_LOCALES): robots "index, follow, max-image-preview:large", hreflang
 *     for each indexed locale + x-default → /en; other locales: "noindex, follow", no hreflang
 *   - sitemap.xml and sitemap-images.xml list indexed locales only
 *   - festival dates, against the page's build date (<meta name="build-date">):
 *     the featured date (next occurrence / in progress / expected month) is never in
 *     the past; Event JSON-LD = the featured verified occurrence only (never a past or
 *     unconfirmed one); a year in the title = the featured occurrence's year;
 *     "last held" dates are in the past; every festival page features a date
 *   - image frames: every element with the `arch` class contains an <img> or the
 *     ArtFallback placeholder (data-art-fallback); an empty arch fails
 *   - titles and descriptions unique within each locale
 *   - JSON-LD parses; Google rich-result rules for Event and BreadcrumbList
 *     (developers.google.com/search/docs/appearance/structured-data), and
 *     schema.org basics for TouristAttraction, TouristTrip, WebSite, Organization,
 *     and Google's rules for Article (headline, image, dates, author) and FAQPage
 * Exits 1 with a list of problems.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const dir = new URL("../.next/server/app/", import.meta.url).pathname;
const seoTs = readFileSync(new URL("../lib/seo.ts", import.meta.url), "utf8");
const INDEXED = JSON.parse(seoTs.match(/INDEXED_LOCALES = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith(".html") && !/_not-found|_global-error|global-not-found/.test(p)) files.push(p);
  }
})(dir);

const problems = [];

// A place whose history has a blog post leaves "history" to the post: its title (seoTitle or the
// meta.placeTitleVisit template) must not say it in any locale. The plain placeTitle template
// ("timings, history & guide") competed with the post: Dashashwamedh Ghat slid from position 19 to
// 26 after its post (Dec 2026).
{
  const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));
  const HISTORY = { en: /history/i, hi: /इतिहास/, mr: /इतिहास/, sa: /इतिहास/, ta: /வரலாறு/, te: /చరిత్ర/, kn: /ಇತಿಹಾಸ/, ml: /ചരിത്രം/, bn: /ইতিহাস/, as: /ইতিহাস/, or: /ଇତିହାସ/, gu: /ઇતિહાસ/, pa: /ਇਤਿਹਾਸ/ };
  for (const f of readdirSync(new URL("../content/blog/", import.meta.url))) {
    if (!f.endsWith(".json") || f === "calendar.json") continue;
    const post = read(`content/blog/${f}`);
    if (post.topic?.kind !== "places") continue;
    for (const l of INDEXED) {
      const file = join(dir, l, "places", `${post.topic.id}.html`);
      let html;
      try {
        html = readFileSync(file, "utf8");
      } catch {
        continue; // rendered on demand, not prerendered
      }
      const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
      if (HISTORY[l]?.test(title)) problems.push(`${l}/places/${post.topic.id}: title says "history", which blog/${post.slug} owns: "${title}"`);
    }
  }
}

/** Arch frames (class token "arch") that contain neither an <img> nor data-art-fallback. */
const VOID = new Set(["img", "source", "br", "hr", "input", "meta", "link", "wbr", "area", "base", "col", "embed", "track"]);
function emptyArches(html) {
  const body = html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
  const stack = []; // { tag, arch, filled }
  let empty = 0, total = 0;
  for (const m of body.matchAll(/<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g)) {
    const [, close, rawTag, attrs, selfClose] = m;
    const tag = rawTag.toLowerCase();
    if (close) {
      // pop to the matching tag (tolerates sloppy nesting)
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i].tag !== tag) continue;
        const [el] = stack.splice(i, stack.length - i).slice(0, 1);
        if (el.arch) { total++; if (!el.filled) empty++; }
        break;
      }
      continue;
    }
    const filling = tag === "img" || /\bdata-art-fallback\b/.test(attrs);
    if (filling) for (const s of stack) s.filled = true;
    if (VOID.has(tag) || selfClose) continue;
    const cls = attrs.match(/\bclass="([^"]*)"/)?.[1] ?? "";
    stack.push({ tag, arch: cls.split(/\s+/).includes("arch"), filled: filling });
  }
  return { empty, total };
}
const bad = (file, msg) => problems.push(`${relative(dir, file)}: ${msg}`);
const titles = new Map(), descs = new Map();
const longTitles = [], shortDescs = [];
let promoSlots = 0;
const noPromoMarker = [];
let archTotal = 0;
const isoDate = /^\d{4}-\d{2}-\d{2}(T[\d:.+-Z]+)?$/;
const absUrl = (u) => typeof u === "string" && /^https:\/\//.test(u);
const counts = {};

function checkLd(file, o) {
  const type = o["@type"];
  counts[type] = (counts[type] ?? 0) + 1;
  if (o["@context"] !== "https://schema.org") bad(file, `${type}: @context must be https://schema.org`);
  switch (type) {
    case "Event": {
      if (!o.name) bad(file, "Event: missing name");
      if (!isoDate.test(o.startDate ?? "")) bad(file, "Event: startDate must be ISO 8601");
      if (o.endDate && !isoDate.test(o.endDate)) bad(file, "Event: endDate must be ISO 8601");
      if (o.endDate && o.endDate < o.startDate) bad(file, "Event: endDate before startDate");
      const loc = o.location;
      if (!loc || loc["@type"] !== "Place" || !loc.name || !loc.address) bad(file, "Event: location must be a Place with name and address");
      else if (!loc.address.addressLocality || !loc.address.addressCountry) bad(file, "Event: location.address needs addressLocality and addressCountry");
      for (const k of ["description", "image", "eventStatus", "endDate"]) if (!o[k]) bad(file, `Event: recommended property ${k} missing`);
      if (o.eventStatus && !o.eventStatus.startsWith("https://schema.org/")) bad(file, "Event: eventStatus must be a schema.org URL");
      break;
    }
    case "BreadcrumbList": {
      const items = o.itemListElement ?? [];
      if (items.length < 2) bad(file, "BreadcrumbList: needs at least two ListItems");
      items.forEach((it, i) => {
        if (it["@type"] !== "ListItem") bad(file, `BreadcrumbList[${i}]: not a ListItem`);
        if (it.position !== i + 1) bad(file, `BreadcrumbList[${i}]: position should be ${i + 1}`);
        if (!it.name) bad(file, `BreadcrumbList[${i}]: missing name`);
        if (i < items.length - 1 && !absUrl(it.item)) bad(file, `BreadcrumbList[${i}]: item must be an absolute URL`);
      });
      break;
    }
    case "TouristAttraction": {
      if (!o.name) bad(file, "TouristAttraction: missing name");
      if (typeof o.geo?.latitude !== "number" || typeof o.geo?.longitude !== "number") bad(file, "TouristAttraction: geo latitude/longitude must be numbers");
      if (!absUrl(o.url)) bad(file, "TouristAttraction: url must be absolute");
      break;
    }
    case "TouristTrip":
      if (!o.name || !o.itinerary?.itemListElement?.length) bad(file, "TouristTrip: needs name and itinerary");
      break;
    case "Organization":
      if (!o.name || !absUrl(o.url) || !absUrl(o.logo?.url ?? o.logo)) bad(file, "Organization: needs name, absolute url and logo");
      if (o.sameAs && (!Array.isArray(o.sameAs) || o.sameAs.some((u) => !absUrl(u)))) bad(file, "Organization: sameAs must be absolute URLs");
      break;
    case "Article":
    case "BlogPosting": {
      if (!o.headline || o.headline.length > 110) bad(file, "Article: headline missing or over 110 characters");
      if (![o.image].flat().every((u) => absUrl(u?.url ?? u))) bad(file, "Article: image must be absolute URL(s)");
      for (const k of ["datePublished", "dateModified"]) if (!/^\d{4}-\d{2}-\d{2}/.test(o[k] ?? "")) bad(file, `Article: ${k} missing or not ISO 8601`);
      if (o.dateModified < o.datePublished) bad(file, "Article: dateModified before datePublished");
      if (!o.author?.name || !o.publisher?.name) bad(file, "Article: needs author.name and publisher.name");
      break;
    }
    case "FAQPage": {
      const qs = o.mainEntity ?? [];
      if (!qs.length) bad(file, "FAQPage: no questions");
      qs.forEach((q, i) => {
        if (q["@type"] !== "Question" || !q.name || q.acceptedAnswer?.["@type"] !== "Answer" || !q.acceptedAnswer?.text) bad(file, `FAQPage[${i}]: needs Question name and Answer text`);
      });
      break;
    }
    case "AboutPage":
    case "WebPage":
      if (!absUrl(o.url) || !o.name) bad(file, `${o["@type"]}: needs name and absolute url`);
      break;
    case "WebSite":
      if (!o.name || !absUrl(o.url)) bad(file, "WebSite: needs name and absolute url");
      // Google reads the site name from WebSite markup for the domain root.
      else if (new URL(o.url).pathname !== "/") bad(file, `WebSite: url must be the domain root, not ${o.url}`);
      break;
    case "TouristDestination":
      if (!o.name || !o.geo) bad(file, "TouristDestination: needs name and geo");
      break;
    default:
      bad(file, `unexpected JSON-LD type ${type}`);
  }
}

for (const file of files) {
  const html = readFileSync(file, "utf8");
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  const desc = html.match(/<meta name="description" content="(.*?)"/)?.[1];
  const canonical = html.match(/<link rel="canonical" href="(.*?)"/)?.[1];
  const alts = [...html.matchAll(/<link rel="alternate" hrefLang="(.*?)" href="(.*?)"/g)];
  if (!title) bad(file, "no <title>");
  if (!desc) bad(file, "no meta description");
  else if (desc.length > 320) bad(file, `description is ${desc.length} characters`);
  const loc0 = relative(dir, file).split(/[/.]/)[0];
  const robots = html.match(/<meta name="robots" content="(.*?)"/)?.[1];
  if (!canonical) bad(file, "no canonical");
  else if (!new URL(canonical).pathname.startsWith(`/${loc0}`)) bad(file, `canonical ${canonical} is not this page`);
  // House ad: a page with neither a card slot nor the off marker gets the bar fixed to the
  // bottom of the screen, where a Google anchor ad would sit (components/ui/Promo.tsx).
  if (html.includes("data-promo-slot")) promoSlots++;
  else if (!html.includes("data-promo-off")) noPromoMarker.push(relative(dir, file));
  // Open Graph: every page its own (lib/pages.ts → social). A page without its own openGraph
  // inherits the layout's, i.e. the home page's title and URL.
  const ogUrl = html.match(/<meta property="og:url" content="(.*?)"/)?.[1];
  const ogSite = html.match(/<meta property="og:site_name" content="(.*?)"/)?.[1];
  if (ogSite !== "Kashidwar") bad(file, `og:site_name is "${ogSite ?? ""}" (expected "Kashidwar")`);
  if (!html.includes('<meta property="og:locale"')) bad(file, "no og:locale");
  if (canonical && ogUrl !== canonical) bad(file, `og:url ${ogUrl ?? "(none)"} is not the canonical ${canonical}`);
  // Length budget (search results show about 60 characters of a title and 120-160 of a
  // description): reported, not failed, so the daily content review can still deploy.
  const plain = (x) => x.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  if (loc0 === "en" && title && plain(title).length > 65) longTitles.push(`${plain(title).length} ${relative(dir, file)}`);
  if (desc && plain(desc).length < 110) shortDescs.push(`${plain(desc).length} ${relative(dir, file)}`);
  if (INDEXED.includes(loc0)) {
    if (robots !== "index, follow, max-image-preview:large") bad(file, `robots is "${robots}" (expected "index, follow, max-image-preview:large")`);
    if (alts.length !== INDEXED.length + 1) bad(file, `${alts.length} hreflang links (expected ${INDEXED.length + 1})`);
    if (alts.some((a) => a[1] !== "x-default" && !INDEXED.some((l) => new URL(a[2]).pathname.split("/")[1] === l))) bad(file, "hreflang points at a noindexed locale");
    const xd = alts.find((a) => a[1] === "x-default")?.[2];
    if (!xd || !/\/en(\/|$)/.test(new URL(xd).pathname + "/")) bad(file, `x-default is ${xd}`);
    if (canonical && !alts.some((a) => a[2] === canonical)) bad(file, "canonical is not among its hreflang alternates");
  } else {
    if (robots !== "noindex, follow") bad(file, `robots is "${robots}" (expected "noindex, follow")`);
    if (alts.length) bad(file, `noindexed page has ${alts.length} hreflang links`);
  }
  // Unique within a locale; the same words in two languages (e.g. mr/sa) are hreflang siblings.
  const loc = relative(dir, file).split(/[/.]/)[0];
  if (title) titles.set(loc + "|" + title, [...(titles.get(loc + "|" + title) ?? []), file]);
  if (desc) descs.set(loc + "|" + desc, [...(descs.get(loc + "|" + desc) ?? []), file]);
  const arches = emptyArches(html);
  if (arches.empty) bad(file, `${arches.empty} of ${arches.total} image frames are empty (no photo and no ArtFallback)`);
  archTotal += arches.total;
  const events = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    let data;
    try { data = JSON.parse(m[1]); } catch { bad(file, "JSON-LD does not parse"); continue; }
    for (const o of [data].flat()) { checkLd(file, o); if (o["@type"] === "Event") events.push(o); }
  }
  // Festival dates (FestivalDateLine): featured next/now/expected + "last held".
  const build = html.match(/<meta name="build-date" content="(\d{4}-\d{2}-\d{2})"/)?.[1];
  if (!build) bad(file, "no build-date meta");
  const featured = [...html.matchAll(/<p data-featured="" data-event-date="([^"]+)"(?: data-event-end="([^"]+)")?[^>]*>.*?<time(?: dateTime="([^"]*)")?>([^<]+)<\/time>/gs)].map((m) => ({ iso: m[1], end: m[2], dt: m[3], label: m[4].trim() }));
  const lastHeld = [...html.matchAll(/data-last-held="([^"]+)"/g)].map((m) => m[1]);
  for (const f of featured) {
    if (!f.label) bad(file, "empty featured date");
    if (f.iso.startsWith("expected-")) {
      if (build && f.iso.slice(9) < build.slice(0, 7)) bad(file, `expected month ${f.iso.slice(9)} is before the build month`);
    } else {
      if (f.dt !== f.iso) bad(file, `featured date ${f.iso} has <time dateTime="${f.dt}">`);
      if (build && (f.end ?? f.iso) < build) bad(file, `featured date ${f.iso}–${f.end} is in the past (build ${build})`);
    }
  }
  for (const d of lastHeld) if (build && d >= build) bad(file, `"last held" ${d} is not in the past`);
  const isGuide = /\/(guides|blog)\//.test(relative(dir, file));
  for (const e of events) {
    // Festival pages: the Event is the featured occurrence. Guides about an event: the Event
    // is the guide's own event, shown in its banner, and must not have ended.
    if (!isGuide && !featured.some((f) => f.iso === e.startDate)) bad(file, `Event ${e.startDate} is not the featured date`);
    if (build && (e.endDate ?? e.startDate) < build) bad(file, `Event ${e.startDate} is in the past`);
    if (lastHeld.includes(e.startDate)) bad(file, `Event marks up a past occurrence ${e.startDate}`);
    if (!String(e.name).includes(e.startDate.slice(0, 4))) bad(file, `Event name "${e.name}" does not carry its year`);
  }
  const isFestival = /\/festivals\//.test(relative(dir, file));
  const mainFeatured = featured[0];
  if (isFestival) {
    if (!mainFeatured) bad(file, "festival page features no date");
    else if (mainFeatured.iso.startsWith("expected-") ? events.length > 0 : events.length !== 1) bad(file, "Event JSON-LD must exist exactly when a verified next date is featured");
  }
  const titleYear = title?.match(/\b(20\d\d)\b/)?.[1];
  if (titleYear && isFestival && !(mainFeatured && !mainFeatured.iso.startsWith("expected-") && mainFeatured.iso.startsWith(titleYear))) bad(file, `title says ${titleYear} but the featured date is ${mainFeatured?.iso}`);
}
// Sitemaps: indexed locales only.
for (const [name, re] of [["sitemap.xml.body", /<loc>([^<]+)<\/loc>/g], ["sitemap-images.xml.body", /<loc>([^<]+)<\/loc>/g]]) {
  let body;
  try { body = readFileSync(join(dir, name), "utf8"); } catch { problems.push(`${name}: not found in the build`); continue; }
  const locs = [...body.matchAll(re)].map((m) => new URL(m[1]).pathname.split("/")[1]);
  const stray = [...new Set(locs.filter((l) => !INDEXED.includes(l)))];
  if (stray.length) problems.push(`${name}: lists noindexed locales ${stray.join(", ")}`);
  const hl = [...body.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].filter((m) => m[1] !== "x-default" && !INDEXED.includes(new URL(m[2]).pathname.split("/")[1]));
  if (hl.length) problems.push(`${name}: ${hl.length} hreflang alternates point at noindexed locales`);
  if (name === "sitemap.xml.body") {
    // Real change dates (scripts/gen-lastmod.mjs), not the build time on every URL.
    const days = new Set([...body.matchAll(/<lastmod>([^<]{10})/g)].map((m) => m[1]));
    if (days.size < 5) problems.push(`${name}: only ${days.size} distinct <lastmod> day(s); was the build a shallow git checkout? (lib/lastmod.generated.json)`);
    console.log(`${name}: ${days.size} distinct lastmod days`);
  }
  console.log(`${name}: ${locs.length} URLs`);
}
for (const [t, fs] of titles) if (fs.length > 1) problems.push(`duplicate title "${t}" on ${fs.length} pages: ${fs.slice(0, 3).map((f) => relative(dir, f)).join(", ")}`);
for (const [d, fs] of descs) if (fs.length > 1) problems.push(`duplicate description on ${fs.length} pages: ${fs.slice(0, 3).map((f) => relative(dir, f)).join(", ")} — "${d.slice(0, 60)}…"`);

if (promoSlots && noPromoMarker.length) problems.push(`${noPromoMarker.length} pages have no house-ad slot and no off marker, so they show the fixed bottom bar: ${noPromoMarker.slice(0, 4).join(", ")}`);
console.log(`length report: ${longTitles.length} English titles over 65 characters, ${shortDescs.length} descriptions under 110 (all locales)`);
if (process.env.SEO_LENGTHS) for (const l of [...longTitles, ...shortDescs]) console.log("  " + l);
console.log(`${archTotal} image frames checked`);
console.log(`${files.length} pages · JSON-LD: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", ")}`);
if (problems.length) {
  console.error(`\n✖ ${problems.length} problem(s):\n  ` + problems.slice(0, 60).join("\n  "));
  process.exit(1);
}
console.log("✓ titles, descriptions, canonicals, hreflang and JSON-LD all pass");
