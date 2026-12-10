import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SmoothScroll from "@/components/motion/SmoothScroll";
import SunriseBackground from "@/components/motion/SunriseBackground";
import { FaithGlyphSprite } from "@/components/ui/FaithGlyph";
import { IconSprite } from "@/components/ui/Icon";
import Static from "@/components/ui/Static";
import RevealController from "@/components/motion/RevealController";
import LanguageSwitcher from "@/components/ui/LanguageSwitcher";
import Analytics from "@/components/ui/Analytics";
import AdSense from "@/components/ui/AdSense";
import Promo from "@/components/ui/Promo";
import DeferredFonts from "@/components/ui/DeferredFonts";
import SectionMenu from "@/components/ui/SectionMenu";
import SiteHeader from "@/components/ui/SiteHeader";
import { SECTIONS } from "@/lib/sections";
import SoundToggle from "@/components/ui/SoundToggle";
import IncenseCursor from "@/components/motion/IncenseCursor";
import { fontClassesFor, fontLoadSpecsFor } from "@/lib/fonts";
import { LOCALES, type Locale } from "@/lib/i18n/locales";
import { routing } from "@/lib/i18n/routing";
import { alternatesFor } from "@/lib/pages";
import { isIndexed } from "@/lib/seo";
import { BUILD_DATE } from "@/lib/festivalDates";
import { ADSENSE_CLIENT, BRAND, SITE_URL } from "@/lib/site";
import { placeCount } from "@/lib/content";
import { adsForLocale } from "@/lib/ads";
import { ACTIVE_OFFERS, promoEnabled, type OfferId, type PromoCopy } from "@/lib/promo";
import "../globals.css";

/**
 * Runs before the loader markup is parsed: if this session already saw the
 * diya ignite, hide the overlay instantly so repeat navigations don't flash.
 */
// Repeat visits (the session has loaded the body fonts once): attach their
// classes before first paint so nothing swaps. First visits: see DeferredFonts.
const FONT_SNIPPET = (fontClasses: string) =>
  "try{if(sessionStorage.getItem('kashi:fonts')==='1'){var h=document.documentElement;h.className+=' " +
  fontClasses +
  "'}}catch(e){}" +
  // Blur-up: mark lazy photos loaded so they fade in over their placeholder (see Photo).
  ";document.addEventListener('load',function(e){var t=e.target;t&&t.classList&&t.classList.contains('photo-fade')&&t.classList.add('is-loaded')},true)";

// Only the 13 prerendered locales exist. Without this, `/anything.txt` matched
// [locale] with locale="anything.txt" and crashed (500) instead of a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: Omit<LayoutProps<"/[locale]">, "children">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const bcp47 = LOCALES[locale as Locale]?.bcp47 ?? "hi-IN";
  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t("homeTitle"),
      // No " · Kashi" suffix: Google shows the site name on its own line, and the suffix pushed
      // most titles past the ~60 characters results show (Dec 2026).
      template: "%s",
    },
    description: t("description", { count: placeCount(locale) }),
    applicationName: t("siteName"),
    alternates: alternatesFor(locale, ""),
    openGraph: {
      type: "website",
      siteName: BRAND,
      title: t("homeTitle"),
      description: t("description", { count: placeCount(locale) }),
      url: `/${locale}`,
      locale: bcp47.replace("-", "_"),
      alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => LOCALES[l].bcp47.replace("-", "_")),
      images: [{ url: `/media/og/og-${locale}.png`, width: 1200, height: 630, alt: t("title") }],
    },
    twitter: { card: "summary_large_image", title: t("homeTitle"), description: t("description", { count: placeCount(locale) }), images: [`/media/og/og-${locale}.png`] },
    // Locales outside lib/seo.ts → INDEXED_LOCALES get noindex (all 13 are indexed since 6 Nov 2026).
    // Indexed pages allow large image previews in search and Discover.
    robots: isIndexed(locale) ? { index: true, follow: true, "max-image-preview": "large" } : { index: false, follow: true },
    manifest: "/manifest.webmanifest",
    // The date festival "next occurrence" logic ran against (scripts/check-seo.mjs reads it).
    // AdSense site ownership (meta-tag method), only where ad code is allowed (lib/ads.ts).
    other: { "build-date": BUILD_DATE, ...(adsForLocale(locale) ? { "google-adsense-account": ADSENSE_CLIENT } : {}) },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/icon.svg", type: "image/svg+xml" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const meta = LOCALES[locale as Locale];
  const t = await getTranslations("common");
  const siteName = (await getTranslations("meta"))("siteName");
  const nav = await getTranslations("nav");
  const sectionItems: { id: string; label: string; href?: string }[] = [
    ...SECTIONS.map((s) => ({ id: s.id, label: nav(s.key) })),
    // Page links after the home-page sections: the guides and the history blog.
    { id: "guides", label: nav("guides"), href: `/${locale}/guides` },
    { id: "blog", label: nav("blog"), href: `/${locale}/blog` },
  ];
  // Display faces apply at once; body faces are attached after first paint (see DeferredFonts).
  const fonts = fontClassesFor(locale as Locale);
  // House ad until AdSense is approved (components/ui/Promo.tsx); copy in every locale's messages.
  const [promo, promoRbl, promoHsbc] = await Promise.all([getTranslations("promo"), getTranslations("promoRbl"), getTranslations("promoHsbc")]);
  // One copy per offer; "close" and "sponsored" are shared. The frustrated line falls back to the headline.
  const offerCopy = (m: typeof promo, icon: PromoCopy["icon"]): PromoCopy => ({
    headline: m("headline"),
    support: m("support"),
    short: m("short"),
    frustrated: m.has("frustrated") ? (m.raw("frustrated") as string) : m("headline"),
    cta: m("cta"),
    close: promo("close"),
    sponsored: promo("sponsored"),
    perks: m.raw("perks") as string[],
    barPerks: m("barPerks"),
    footnote: m("footnote"),
    icon,
  });
  // Only the active offers' copy goes to the client (lib/promo.ts → ACTIVE_OFFERS).
  const allOffers = { scapia: () => offerCopy(promo, "plane"), "rbl-irctc": () => offerCopy(promoRbl, "train"), "hsbc-travelone": () => offerCopy(promoHsbc, "plane") } satisfies Record<OfferId, () => PromoCopy>;
  const promoOffers: Partial<Record<OfferId, PromoCopy>> | null = promoEnabled(process.env.NEXT_PUBLIC_PROMO)
    ? Object.fromEntries(ACTIVE_OFFERS.map((id) => [id, allOffers[id]()]))
    : null;

  return (
    <html
      lang={meta.bcp47}
      dir="ltr"
      data-script={meta.script}
      className={`${fonts.immediate} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh flex flex-col font-body text-kashi-ash">
        <script dangerouslySetInnerHTML={{ __html: FONT_SNIPPET(fonts.deferred) }} />
        <RevealController />
        <DeferredFonts classes={fonts.deferred} fonts={fontLoadSpecsFor(locale as Locale)} sample={meta.sample} />
        <Analytics id={process.env.NEXT_PUBLIC_GA_ID ?? ""} />
        {adsForLocale(locale) && <AdSense client={ADSENSE_CLIENT} locale={locale} />}
        <Static>
          <FaithGlyphSprite />
          <IconSprite />
        </Static>
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-kashi focus:bg-kashi-saffron focus:px-4 focus:py-2 focus:text-kashi-night"
        >
          {t("skipToContent")}
        </a>
        {/*
          No NextIntlClientProvider yet: every component that renders copy is a
          Server Component, and client components receive strings as props.
          Add the provider with a scoped `messages` subset when a client
          component genuinely needs useTranslations.
        */}
        <SmoothScroll>
          <SunriseBackground />
          <SiteHeader brand={meta.name === "English" ? "Kashi · काशी" : `${siteName} · Kashi`} homeHref={`/${locale}#hero`}>
            <SectionMenu label={nav("menu")} items={sectionItems} basePath={`/${locale}`} />
            <LanguageSwitcher current={locale as Locale} label={t("chooseLanguage")} />
          </SiteHeader>
          <SoundToggle labels={{ on: t("soundOn"), off: t("soundOff") }} />
          <IncenseCursor />
          {children}
          {promoOffers && <Promo offers={promoOffers} />}
        </SmoothScroll>
      </body>
    </html>
  );
}
