/**
 * House ads for travel credit cards, shown until AdSense is approved
 * (components/ui/Promo.tsx): Scapia (direct referral) and two cards through ReferMyCard by
 * CashKaro. One offer per page, chosen from the page path. Pure helpers with no imports, so
 * tests/promo.test.mjs can load this file directly with Node's type stripping.
 */

export const OFFERS = ["scapia", "rbl-irctc", "hsbc-travelone"] as const;
export type OfferId = (typeof OFFERS)[number];
/**
 * The offers actually shown. Since 10 Dec 2026 only Scapia: the owner found the RBL IRCTC and
 * HSBC TravelOne cards were seen but not clicked. Their copy (messages promoRbl, promoHsbc), links
 * and page routing stay, so adding them back here turns them on again.
 */
export const ACTIVE_OFFERS: readonly OfferId[] = ["scapia"];

/** Referral links (the owner's). The card copy lives in messages: promo, promoRbl, promoHsbc. */
export const OFFER_URLS: Record<OfferId, string> = {
  scapia: "https://apply.scapia.cards/landing_page?referral_code=a2rjio",
  "rbl-irctc": "https://refermycard.in/s/MXaxDEF",
  "hsbc-travelone": "https://refermycard.in/s/zWhydf5",
};
/** Kept for callers of the single-offer version. */
export const PROMO_URL = OFFER_URLS.scapia;

/** Pages about getting here by train get the IRCTC card; flights, airport, lounges and forex get a flying card. */
const TRAIN = /\/(guides\/(how-to-reach-varanasi|varanasi-to-sarnath|varanasi-trip-cost|varanasi-in-2-days|kashi-tamil-sangamam-\d+|ravidas-jayanti-\d+)|itineraries)(\/|$)/;
/** Flights and foreign spends: the air-miles card. Airport and lounges: Scapia (lounge, meal, spa). */
const MILES = /\/guides\/(flights-to-varanasi|currency-exchange-in-varanasi)(\/|$)/;
const AIRPORT = /\/guides\/(varanasi-airport|lounges-in-varanasi)(\/|$)/;

/** A small stable hash, so a page always shows the same offer (no flicker between visits). */
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/**
 * The offer a page would get with every offer active: train pages → RBL IRCTC; flights and forex →
 * HSBC TravelOne; airport and lounges → Scapia; every other page → one of the three. The locale
 * prefix is ignored, so a page shows the same card in every language.
 */
export function routeOffer(pathname: string): OfferId {
  const path = localeless(pathname);
  if (TRAIN.test(path)) return "rbl-irctc";
  if (MILES.test(path)) return "hsbc-travelone";
  if (AIRPORT.test(path)) return "scapia";
  return OFFERS[hash(path) % OFFERS.length];
}

const localeless = (pathname: string) => (pathname || "/").replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/";

/** The offer shown on a page: its routed offer when that one is active, else a stable active one. */
export function pickOffer(pathname: string): OfferId {
  const routed = routeOffer(pathname);
  return ACTIVE_OFFERS.includes(routed) ? routed : ACTIVE_OFFERS[hash(localeless(pathname)) % ACTIVE_OFFERS.length];
}
/** localStorage key holding the epoch-ms time the visitor closed the promo (no cookie) */
export const PROMO_DISMISS_KEY = "promoDismissedAt";
export const PROMO_DISMISS_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** NEXT_PUBLIC_PROMO=off removes the promo everywhere (for the day real ads take the slot). */
export const promoEnabled = (flag: string | undefined) => (flag ?? "").trim().toLowerCase() !== "off";

/** True while a stored dismissal is younger than 30 days. Junk or future timestamps count as not dismissed. */
export function isDismissed(stored: string | null, now: number): boolean {
  if (!stored) return false;
  const at = Number(stored);
  if (!Number.isFinite(at) || at <= 0 || at > now) return false;
  return now - at < PROMO_DISMISS_DAYS * DAY_MS;
}

export interface PromoCopy {
  headline: string;
  support: string;
  short: string;
  /** "{situation} …": the first clause is the page's own frustrated outcome */
  frustrated: string;
  cta: string;
  close: string;
  sponsored: string;
  perks: string[];
  barPerks: string;
  footnote: string;
  /** Line icon for the card and bar (plane, train) */
  icon?: "plane" | "train";
}

/**
 * The headline for a look and page: the bar always uses the short line; the card uses the
 * frustrated line when the page marks a bad outcome (a slot's data-promo-situation, e.g.
 * "Ropeway not open yet?"), else the default headline.
 */
export function pickHeadline(copy: Pick<PromoCopy, "headline" | "short" | "frustrated">, look: "card" | "bar", situation?: string | null): string {
  if (look === "bar") return copy.short;
  const s = situation?.trim();
  return s ? copy.frustrated.replace("{situation}", s) : copy.headline;
}
