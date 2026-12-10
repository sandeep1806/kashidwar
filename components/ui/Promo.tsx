"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import Icon from "@/components/ui/Icon";
import { OFFER_URLS, PROMO_DISMISS_KEY, isDismissed, pickHeadline, pickOffer, type OfferId, type PromoCopy } from "@/lib/promo";

type Target = { slot: HTMLElement | null; situation: string | null };

const readDismissed = () => {
  try {
    return isDismissed(window.localStorage.getItem(PROMO_DISMISS_KEY), Date.now());
  } catch {
    return false;
  }
};

/**
 * One house ad, two looks. Pages mark a spot with <PromoSlot> (an empty
 * `[data-promo-slot]` div in the server markup, see PromoSlot.tsx); the full
 * card is portalled into it. A page without a slot gets the slim bar fixed to
 * the bottom instead. Nothing renders until after mount, so the server HTML
 * never disagrees with a stored dismissal. Closing it stores the time in
 * localStorage and hides it on every page (and open tab) for 30 days.
 */
export default function Promo({ offers }: { offers: Partial<Record<OfferId, PromoCopy>> }) {
  const pathname = usePathname();
  const [target, setTarget] = useState<Target | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    // Re-run per route: the layout persists across client navigations, the slot does not.
    // Policy pages (about, editorial policy, privacy, credits) carry no ad: no card, no bar.
    const off = !!document.querySelector("[data-promo-off]");
    const slot = document.querySelector<HTMLElement>('[data-promo-slot="primary"]') ?? document.querySelector<HTMLElement>("[data-promo-slot]");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser-only state after mount is the point
    setTarget(off ? null : { slot, situation: slot?.dataset.promoSituation ?? null });
    setDismissed(readDismissed());
  }, [pathname]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === PROMO_DISMISS_KEY) setDismissed(readDismissed());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const showBar = !!target && !target.slot && !dismissed;
  useEffect(() => {
    // Lifts the floating sound toggle above the bar (globals.css → .promo-bar-on).
    document.documentElement.classList.toggle("promo-bar-on", showBar);
    return () => document.documentElement.classList.remove("promo-bar-on");
  }, [showBar]);

  if (!target || dismissed) return null;

  // One offer per page, from its path (lib/promo.ts → pickOffer); "Not now" hides them all.
  const offer = pickOffer(pathname);
  const copy = offers[offer] ?? Object.values(offers)[0];
  if (!copy) return null;
  const icon = copy.icon ?? "plane";

  const close = () => {
    try {
      window.localStorage.setItem(PROMO_DISMISS_KEY, String(Date.now()));
    } catch {}
    setDismissed(true);
  };
  const link = { href: OFFER_URLS[offer], target: "_blank", rel: "sponsored noopener noreferrer" } as const;
  const closeButton = (cls: string) => (
    <button type="button" onClick={close} aria-label={copy.close} className={`promo-close ${cls}`}>
      <Icon name="close" className="h-4 w-4" inline />
    </button>
  );

  if (target.slot) {
    // Phones get a compact card (about a third of the screen): the short headline, the one-line
    // perks and a full-width button. The paragraph and the perk chips repeat each other, so they
    // only show from `sm` up. "Sponsored" leads the card on every size.
    const headline = pickHeadline(copy, "card", target.situation);
    const mobileHeadline = target.situation ? headline : copy.short;
    return createPortal(
      <aside aria-label={copy.sponsored} className="promo-card guide-card relative mt-8">
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-2 text-xs text-kashi-ash/70">
            <Icon name={icon} className="h-4 w-4 flex-none text-kashi-diya" inline />
            {copy.sponsored}
          </p>
          {closeButton("-my-2 -mr-2 flex-none")}
        </div>
        <p className="mt-2 font-display text-lg leading-snug text-kashi-white sm:hidden">{mobileHeadline}</p>
        <p className="mt-2 hidden font-display text-2xl leading-snug text-kashi-white sm:block">{headline}</p>
        <p className="mt-2 text-sm text-kashi-diya sm:hidden">{copy.barPerks}</p>
        <p className="mt-3 hidden text-base leading-relaxed text-kashi-ash/90 sm:block">{copy.support}</p>
        <ul className="mt-4 hidden flex-wrap gap-2 text-xs sm:flex">
          {copy.perks.map((p) => (
            <li key={p} className="rounded-full border border-kashi-diya/40 px-2.5 py-1 text-kashi-diya">{p}</li>
          ))}
        </ul>
        <div className="mt-4 sm:mt-5 sm:flex sm:items-center sm:gap-5">
          <a {...link} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-kashi bg-kashi-saffron px-5 py-2.5 text-center text-sm font-medium text-kashi-night transition-colors hover:bg-kashi-marigold sm:inline-flex sm:w-auto sm:flex-none">
            {copy.cta}
            <Icon name="arrow-right" className="h-4 w-4 flex-none" inline />
          </a>
          <p className="mt-3 text-[11px] leading-snug text-kashi-ash/60 sm:mt-0 sm:text-xs sm:leading-relaxed sm:text-kashi-ash/70">{copy.footnote}</p>
        </div>
      </aside>,
      target.slot,
    );
  }

  return (
    <aside aria-label={copy.sponsored} className="promo-bar fixed inset-x-0 bottom-0 z-[85]">
      <div className="container-kashi flex items-center gap-3 py-2">
        <Icon name={icon} className="h-5 w-5 flex-none text-kashi-diya" inline />
        <p className="min-w-0 flex-1 truncate text-sm text-kashi-white">
          {copy.short}
          <span className="text-kashi-diya"> · {copy.barPerks}</span>
        </p>
        <a {...link} className="inline-flex min-h-10 flex-none items-center rounded-kashi bg-kashi-saffron px-3 text-sm font-medium text-kashi-night transition-colors hover:bg-kashi-marigold">
          {copy.cta}
        </a>
        {closeButton("relative flex-none")}
      </div>
    </aside>
  );
}
