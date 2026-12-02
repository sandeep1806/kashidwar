import type { MetadataRoute } from "next";
import { languageAlternates } from "@/lib/pages";
import { INDEXED_LOCALES } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { sitemapPages } from "@/lib/sitemapEntries";
import lastmod from "@/lib/lastmod.generated.json";

/** Real per-locale change dates (scripts/gen-lastmod.mjs); empty in a shallow checkout. */
const LASTMOD = lastmod as Record<string, Record<string, string>>;

/**
 * Every page (home, places, festivals, projects, itineraries, credits) in the
 * indexed locales (lib/seo.ts), each with hreflang alternates for the other
 * indexed locale(s) and x-default → English. Photos: /sitemap-images.xml.
 * <lastmod> is the date the page's content last changed in that locale (git history,
 * scripts/gen-lastmod.mjs), so Google can trust it; the build date is only a fallback.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return sitemapPages().flatMap((page) => {
    const languages = Object.fromEntries(Object.entries(languageAlternates(page.path)).map(([k, v]) => [k, `${SITE_URL}${v}`]));
    return INDEXED_LOCALES.map((l) => ({
      url: `${SITE_URL}/${l}${page.path}`,
      lastModified: LASTMOD[page.path]?.[l]
        ? new Date(LASTMOD[page.path][l])
        : page.lastModified
          ? new Date(page.lastModified + "T00:00:00Z")
          : lastModified,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      alternates: { languages },
    }));
  });
}

