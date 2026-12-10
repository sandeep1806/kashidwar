// Server-side helpers for the per-item pages (/[locale]/places/<id>, …).
import { festivals, itineraries, places, projects, type Festival, type Itinerary, type PhotoData, type Place, type Project } from "@/lib/content";
import { LOCALES, type Locale } from "@/lib/i18n/locales";
import { DEFAULT_INDEXED_LOCALE, INDEXED_LOCALES, isIndexed } from "@/lib/seo";
import { BRAND, SITE_URL, feedFor } from "@/lib/site";
import lastmod from "@/lib/lastmod.generated.json";

export type Kind = "places" | "festivals" | "projects" | "itineraries";

export const itinerarySlug = (it: Itinerary) => `${it.days}-day`;

/**
 * The place that best represents an itinerary: the first one it visits that
 * the shorter plans do not (Sarnath for 2 days, a faith site for 3), so each
 * plan gets its own photo instead of all opening on Assi Ghat.
 */
export function itineraryLeadPlace(it: Itinerary): string | undefined {
  const ids = (x: Itinerary) => x.plan.flatMap((d) => d.stops.map((s) => s.placeId)).filter((v): v is string => !!v);
  const shorter = new Set(itineraries.filter((x) => x.days < it.days).flatMap(ids));
  const own = ids(it);
  return own.find((id) => !shorter.has(id)) ?? own[0];
}
export const itineraryBySlug = (slug: string) => itineraries.find((it) => itinerarySlug(it) === slug);

export const SLUGS: Record<Kind, string[]> = {
  places: places.map((p) => p.id),
  festivals: festivals.map((f) => f.id),
  projects: projects.map((p) => p.id),
  itineraries: itineraries.map(itinerarySlug),
};

/** Home-page section each kind belongs to (breadcrumbs, "back to" links). */
export const SECTION_OF: Record<Kind, { id: string; navKey: string }> = {
  places: { id: "places", navKey: "places" },
  festivals: { id: "festivals", navKey: "festivals" },
  projects: { id: "projects", navKey: "projects" },
  itineraries: { id: "itineraries", navKey: "itineraries" },
};

export const pagePath = (kind: Kind, slug: string) => `/${kind}/${slug}`;
export const pageUrl = (locale: Locale, kind: Kind, slug: string) => `/${locale}${pagePath(kind, slug)}`;
export const absolute = (path: string) => `${SITE_URL}${path}`;

/** hreflang map for a locale-less path ("" for home): indexed locales only, x-default → English. */
export function languageAlternates(path: string): Record<string, string> {
  const languages: Record<string, string> = Object.fromEntries(INDEXED_LOCALES.map((l) => [LOCALES[l].bcp47, `/${l}${path}`]));
  languages["x-default"] = `/${DEFAULT_INDEXED_LOCALE}${path}`;
  return languages;
}

/**
 * `alternates` for a page's metadata: a self canonical always; hreflang only
 * on indexed locales (noindexed pages are not part of the hreflang set).
 */
export function alternatesFor(locale: string, path: string) {
  const feed = feedFor(locale);
  return {
    canonical: `/${locale}${path}`,
    ...(isIndexed(locale) ? { languages: languageAlternates(path) } : {}),
    types: { "application/rss+xml": [{ url: feed.url, title: feed.title }] },
  };
}

/** Open Graph image with its pixel size (the largest self-hosted width), else the 1200×630 locale card. */
export function ogImage(photo: PhotoData | null, locale: string, alt: string) {
  return photo
    ? { url: `${photo.src}-${photo.widths.at(-1)}.webp`, width: photo.width, height: photo.height, alt: photo.alt || alt }
    : { url: `/media/og/og-${locale}.png`, width: 1200, height: 630, alt };
}

/** Great-circle distance in km. */
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Transport hubs for "how to reach" (coordinates from OpenStreetMap). */
export const HUBS = [
  { key: "hubJunction", lat: 25.3269, lng: 82.9879 },
  { key: "hubAirport", lat: 25.4524, lng: 82.8593 },
  { key: "hubGodowlia", lat: 25.3095, lng: 83.0073 },
] as const;

export function hubDistances(p: { lat: number; lng: number }) {
  return HUBS.map((h) => ({ key: h.key, km: Math.max(0.1, Math.round(km(p, h) * 10) / 10) }));
}

export const mapLinks = (p: { lat: number; lng: number }) => ({
  google: `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`,
  osm: `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=17/${p.lat}/${p.lng}`,
});

/** Up to `n` other places, nearest first, favouring the same faith. */
export function relatedPlaces(origin: { lat: number; lng: number; id?: string; faith?: string[] }, n = 4): Place[] {
  return places
    .filter((p) => p.id !== origin.id)
    .map((p) => {
      const shared = origin.faith?.some((f) => p.faith.includes(f as never)) ?? false;
      return { p, score: km(origin, p) * (shared ? 1 : 2.5) };
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, n)
    .map((x) => x.p);
}

/** Places a festival is held at, else places of its faith. */
export function festivalPlaces(f: Festival, n = 4): Place[] {
  const listed = f.placeIds.map((id) => places.find((p) => p.id === id)).filter((p): p is Place => !!p);
  if (listed.length) return listed.slice(0, n);
  return places.filter((p) => p.faith.some((x) => f.faith.includes(x))).slice(0, n);
}

export const festivalsAt = (placeId: string) => festivals.filter((f) => f.placeIds.includes(placeId));

export function projectPlaces(p: Project, n = 3): Place[] {
  return relatedPlaces({ lat: p.lat, lng: p.lng }, n);
}

/** Previous / next in the collection's own order (wraps around). */
export function neighbours<T>(list: T[], index: number): { prev: T; next: T } {
  return { prev: list[(index - 1 + list.length) % list.length], next: list[(index + 1) % list.length] };
}

/** schema.org BreadcrumbList: Home → section (home anchor) → this page. */
export function breadcrumbLd(locale: Locale, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absolute(it.path) })),
  };
}

/**
 * Walking / road time between two points for the distance cards. Lanes are not
 * straight: walking distance is taken as 1.3× the straight line at 4.5 km/h;
 * road distance as 1.4× at 22 km/h (city traffic). Rounded to 5 minutes.
 */
export function travelEstimate(straightKm: number): { mode: "walk" | "ride"; minutes: number } {
  if (straightKm <= 2) return { mode: "walk", minutes: Math.max(5, Math.round((straightKm * 1.3) / 4.5 * 60 / 5) * 5) };
  return { mode: "ride", minutes: Math.max(10, Math.round((straightKm * 1.4) / 22 * 60 / 5) * 5) };
}

/** The nearest other listed place and the walk to it (for "at a glance"). */
export function nearestPlace(origin: { id: string; lat: number; lng: number }): { place: Place; minutes: number } | null {
  let best: { place: Place; d: number } | null = null;
  for (const p of places) {
    if (p.id === origin.id) continue;
    const d = km(origin, p);
    if (!best || d < best.d) best = { place: p, d };
  }
  if (!best) return null;
  return { place: best.place, minutes: Math.max(2, Math.round((best.d * 1.3) / 4.5 * 60)) };
}

/**
 * The lead under a photo hero: the first sentence of the summary (the second
 * too when the first is very short). Splits on Devanagari danda or full stop.
 */
export function leadOf(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const ends: number[] = [];
  const re = /[।.!?]+["”']?(?=\s|$)/g;
  for (let m = re.exec(clean); m; m = re.exec(clean)) {
    // Not a sentence end: "St." "Dr." and similar abbreviations
    if (/\b(St|Dr|Mt|No|Rs|vs|Sq|Jr|Sr)$/.test(clean.slice(0, m.index))) continue;
    ends.push(m.index + m[0].length);
  }
  if (!ends.length) return clean;
  let out = clean.slice(0, ends[0]);
  if (out.length < 70 && ends[1]) out = clean.slice(0, ends[1]);
  return out.trim();
}

/** Meta description: first sentences of the text, up to ~155 characters. */
export function metaDescription(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const stop = Math.max(cut.lastIndexOf("। "), cut.lastIndexOf(". "), cut.lastIndexOf("; "));
  // End on a sentence only when that still leaves a full description (results show ~120–160
  // characters); stopping at the first sentence after 80 left 34 English pages at 82–119.
  return (stop >= 115 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:—–-]+$/, "") + "…").trim();
}

/** og:locale for a locale ("en_IN"). */
export const ogLocale = (locale: string) => (LOCALES[locale as Locale]?.bcp47 ?? "hi-IN").replace("-", "_");

type OgImage = { url: string; width: number; height: number; alt: string };

/**
 * Open Graph and Twitter tags for one page: its own title, description and URL, plus the site name
 * and locale. Next.js replaces the layout's `openGraph` object instead of merging it, so a page
 * that sets none shows the home page's title and URL when shared, and one that sets its own loses
 * og:site_name and og:locale. Every page spreads this into its metadata.
 */
export function social(
  locale: string,
  path: string,
  title: string,
  description: string,
  opts: { image?: OgImage; type?: "website" | "article"; publishedTime?: string; modifiedTime?: string } = {},
) {
  const image = opts.image ?? { url: `/media/og/og-${locale}.png`, width: 1200, height: 630, alt: title };
  const times = opts.type === "article" ? { publishedTime: opts.publishedTime, modifiedTime: opts.modifiedTime } : {};
  return {
    openGraph: { type: opts.type ?? "website", siteName: BRAND, locale: ogLocale(locale), title, description, url: `/${locale}${path}`, images: [image], ...times },
    twitter: { card: "summary_large_image" as const, title, description, images: [image.url] },
  };
}

/** Title, description, canonical + hreflang and the social tags of a page without its own image. */
export const pageMeta = (locale: string, path: string, title: string, description: string) => ({
  title,
  description,
  alternates: alternatesFor(locale, path),
  ...social(locale, path, title, description),
});

/** Real per-locale change dates (scripts/gen-lastmod.mjs); empty in a shallow checkout. */
const LASTMOD = lastmod as Record<string, Record<string, string>>;

/** The date (YYYY-MM-DD) a page last really changed in this locale, if known. */
export const lastModified = (path: string, locale: string): string | undefined => LASTMOD[path]?.[locale]?.slice(0, 10);

/** "Updated <date>" for a page, from lastModified; null when the date is unknown. */
export function updatedStamp(path: string, locale: string, label: (date: string) => string): { iso: string; text: string } | null {
  const iso = lastModified(path, locale);
  if (!iso) return null;
  const fmt = new Intl.DateTimeFormat(LOCALES[locale as Locale]?.bcp47 ?? "hi-IN", { dateStyle: "long", timeZone: "UTC" });
  return { iso, text: label(fmt.format(new Date(`${iso}T00:00:00Z`))) };
}

/**
 * A "{name}, <city>: …" title template filled without the city when the name already contains it
 * ("Varanasi Ring Road, Varanasi: status…" → "Varanasi Ring Road: status…"). Null when the
 * template has no such city or the name does not repeat it; then use the normal translation.
 */
export function withoutRepeatedCity(template: string, values: Record<string, string>): string | null {
  const city = template.match(/^\{name\}, ([^:]+):/)?.[1];
  if (!city || !values.name?.includes(city)) return null;
  return template.replace(`{name}, ${city}:`, "{name}:").replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
}
