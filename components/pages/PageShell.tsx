import type { ReactNode } from "react";
import SectionHeading from "@/components/ui/SectionHeading";
import SiteFooter from "@/components/ui/SiteFooter";
import Static from "@/components/ui/Static";
import Photo from "@/components/ui/Photo";
import PromoSlot from "@/components/ui/PromoSlot";
import ArtFallback from "@/components/ui/ArtFallback";
import FaithGlyph from "@/components/ui/FaithGlyph";
import PlaceArt from "@/components/ui/PlaceArt";
import type { Faith, PhotoData, PlaceType } from "@/lib/contentTypes";
import type { Locale } from "@/lib/i18n/locales";

export interface Crumb {
  name: string;
  href: string;
}

/**
 * Layout for the per-item pages (places, festivals, projects, itineraries):
 * breadcrumb, bilingual H1 beside an arch-framed photo, then the body.
 * Everything except `island` is server-rendered and not hydrated.
 */
export default function PageShell({
  locale,
  path,
  crumbs,
  chips,
  title,
  secondary,
  subtitle,
  lead,
  photo,
  faith,
  placeType,
  children,
  island,
  after,
  variant = "default",
  longTitle = false,
  strip,
  gallery,
}: {
  locale: Locale;
  /** Locale-less path of this page, for the footer's language links */
  path: string;
  crumbs: Crumb[];
  chips?: ReactNode;
  title: string;
  secondary: string;
  /** Shown directly under the H1 (e.g. a festival's date) */
  subtitle?: ReactNode;
  lead?: ReactNode;
  photo: PhotoData | null;
  faith: Faith;
  /** Silhouette for the placeholder when there is no photo */
  placeType?: PlaceType;
  children: ReactNode;
  /** Interactive part (map), hydrated */
  island?: ReactNode;
  /** Static content after the island (related, prev/next) */
  after?: ReactNode;
  /**
   * "visual": a wide photo hero with the title over it, an icon fact strip
   * and a short lead; `gallery` (an island) sits between the hero and the body.
   */
  variant?: "default" | "visual";
  /** Long titles (guides): a smaller H1 over the photo */
  longTitle?: boolean;
  strip?: ReactNode;
  gallery?: ReactNode;
}) {
  if (variant === "visual") {
    const heading = (
      <>
        {chips && <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">{chips}</div>}
        <SectionHeading as="h1" id="page-title" locale={locale} title={title} secondary={secondary} align="left" />
        {subtitle && <div className="mt-4">{subtitle}</div>}
      </>
    );
    return (
      <main id="content" className="flex flex-1 flex-col">
        <Static>
          <article className="pt-24 sm:pt-28">
            <div className="container-kashi">
              <Breadcrumbs crumbs={crumbs} />
            </div>
            <div className="visual-hero-wrap">
              {photo ? (
                <div className="visual-hero">
                  <Photo photo={photo} sizes="(min-width: 1280px) 1280px, (min-width: 640px) 100vw, 360px" priority />
                  <div className="visual-hero-shade" />
                  <header className={`visual-hero-text ${longTitle ? "is-long" : ""}`}>{heading}</header>
                </div>
              ) : (
                // No photo yet: a compact title band instead of a tall empty frame, so the facts
                // and text start at once. The full photo hero returns as soon as a photo is added.
                <div className={`visual-hero is-compact place-art place-art-${faith}`}>
                  <header className={`visual-hero-text is-compact ${longTitle ? "is-long" : ""}`}>
                    <span className="compact-hero-art" aria-hidden="true">
                      {placeType ? <PlaceArt type={placeType} className="h-full w-full" /> : <FaithGlyph faith={faith} className="h-full w-full" />}
                    </span>
                    <div className="min-w-0">{heading}</div>
                  </header>
                </div>
              )}
            </div>
            <div className="container-kashi">
              {strip}
              {lead && <div className="mt-6 max-w-3xl text-lg leading-relaxed text-kashi-ash/90 sm:text-xl">{lead}</div>}
              <PromoSlot className="max-w-3xl" />
            </div>
          </article>
        </Static>
        {gallery}
        <Static>
          <div className="container-kashi mt-12 grid gap-12 lg:mt-16 lg:grid-cols-[1.4fr_1fr]">{children}</div>
        </Static>
        {island}
        {after && <Static>{after}</Static>}
        <Static>
          <SiteFooter locale={locale} path={path} />
        </Static>
      </main>
    );
  }
  return (
    <main id="content" className="flex flex-1 flex-col">
      <Static>
        <article className="section-kashi pb-6 pt-28 sm:pt-32">
          <div className="container-kashi">
            <Breadcrumbs crumbs={crumbs} />
            <header className="mt-8 grid items-end gap-10 md:grid-cols-[1.1fr_0.9fr] md:items-center">
              <div>
                {chips && <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">{chips}</div>}
                <SectionHeading as="h1" id="page-title" locale={locale} title={title} secondary={secondary} align="left" />
                {subtitle && <div className="mt-5">{subtitle}</div>}
                {lead && <div className="mt-6 text-lg leading-relaxed text-kashi-ash/90">{lead}</div>}
              </div>
              <div className="arch relative aspect-[4/5] w-full overflow-hidden border border-kashi-rudraksha/60 sm:aspect-[5/4] md:aspect-[4/5]">
                {photo ? (
                  <Photo photo={photo} sizes={[["(min-width: 768px)", "42vw", 4 / 5], ["(min-width: 640px)", "92vw", 5 / 4], [null, "92vw", 4 / 5]]} priority className="ken-burns" />
                ) : (
                  <ArtFallback faith={faith} type={placeType} />
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-kashi-night/70 to-transparent" />
              </div>
            </header>
            <PromoSlot className="max-w-3xl" />
            <div className="mt-14 grid gap-12 lg:grid-cols-[1.4fr_1fr]">{children}</div>
          </div>
        </article>
      </Static>
      {island}
      {after && <Static>{after}</Static>}
      <Static>
        <SiteFooter locale={locale} path={path} />
      </Static>
    </main>
  );
}

/**
 * One line on phones: the crumbs never wrap, a detail page hides its own name (the H1 below says
 * it) and a long crumb is cut with an ellipsis. A wrapping breadcrumb changed height when the deferred regional font
 * swapped in (DeferredFonts) and moved the whole page below it: CLS 0.24 on /ta/places/assi-ghat.
 */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-kashi-ash/70">
      <ol className="flex items-center gap-x-2 sm:flex-wrap">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            // On phones a detail page drops its own name (it is the H1 just below), so the parent fits.
            <li key={c.href} className={`min-w-0 items-center gap-2 ${i === 0 ? "flex flex-none" : last && crumbs.length > 2 ? "hidden sm:flex" : "flex"}`}>
              {i > 0 && <span aria-hidden="true" className="flex-none text-kashi-diya/50">/</span>}
              {last ? (
                <span aria-current="page" className="truncate py-1 text-kashi-ash">{c.name}</span>
              ) : (
                <a href={c.href} title={c.name} className="inline-flex min-h-11 min-w-0 items-center underline decoration-kashi-diya/30 underline-offset-4 hover:text-kashi-white">
                  <span className="truncate py-1">{c.name}</span>
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
