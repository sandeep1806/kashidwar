// Unit tests for the house-ad helpers: `npm test` (Node's test runner with type stripping, no extra dependencies).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ACTIVE_OFFERS, OFFERS, PROMO_DISMISS_DAYS, isDismissed, pickHeadline, pickOffer, promoEnabled, routeOffer } from "../lib/promo.ts";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 10, 4, 12);
const copy = {
  headline: "Lounge, a free meal or a spa before you fly",
  short: "₹1,000 off your first flight",
  frustrated: "{situation} Fly instead with ₹1,000 off",
};

test("not dismissed when nothing is stored or the value is junk", () => {
  for (const v of [null, "", "abc", "0", "-5", "NaN"]) assert.equal(isDismissed(v, NOW), false, String(v));
});

test("dismissed for 30 days after closing, then shown again", () => {
  assert.equal(isDismissed(String(NOW), NOW), true);
  assert.equal(isDismissed(String(NOW - 29 * DAY), NOW), true);
  assert.equal(isDismissed(String(NOW - PROMO_DISMISS_DAYS * DAY + 1), NOW), true);
  assert.equal(isDismissed(String(NOW - PROMO_DISMISS_DAYS * DAY), NOW), false);
  assert.equal(isDismissed(String(NOW - 45 * DAY), NOW), false);
});

test("a timestamp from the future (clock change) does not hide it", () => {
  assert.equal(isDismissed(String(NOW + DAY), NOW), false);
});

test("the env switch turns the promo off only for 'off'", () => {
  assert.equal(promoEnabled(undefined), true);
  assert.equal(promoEnabled(""), true);
  assert.equal(promoEnabled("on"), true);
  assert.equal(promoEnabled("off"), false);
  assert.equal(promoEnabled(" OFF "), false);
});

test("the bar always uses the short headline", () => {
  assert.equal(pickHeadline(copy, "bar"), copy.short);
  assert.equal(pickHeadline(copy, "bar", "Waitlist stuck?"), copy.short);
});

test("the card uses the default headline unless the page marks a frustrated outcome", () => {
  assert.equal(pickHeadline(copy, "card"), copy.headline);
  assert.equal(pickHeadline(copy, "card", null), copy.headline);
  assert.equal(pickHeadline(copy, "card", "   "), copy.headline);
  assert.equal(pickHeadline(copy, "card", "Ropeway not open yet?"), "Ropeway not open yet? Fly instead with ₹1,000 off");
});

test("routing: train pages get the IRCTC card in every language", () => {
  for (const p of ["/en/guides/how-to-reach-varanasi", "/hi/guides/varanasi-to-sarnath", "/ta/itineraries", "/en/itineraries/two-days", "/bn/guides/kashi-tamil-sangamam-2026"]) assert.equal(routeOffer(p), "rbl-irctc", p);
});

test("routing: flights and forex get the air-miles card; airport and lounges get Scapia", () => {
  for (const p of ["/hi/guides/flights-to-varanasi", "/en/guides/currency-exchange-in-varanasi"]) assert.equal(routeOffer(p), "hsbc-travelone", p);
  for (const p of ["/en/guides/varanasi-airport", "/ta/guides/lounges-in-varanasi"]) assert.equal(routeOffer(p), "scapia", p);
});

test("routing: other pages get a stable offer, the same in every locale, and all three appear", () => {
  assert.equal(routeOffer("/en/places/assi-ghat"), routeOffer("/ta/places/assi-ghat"));
  assert.equal(routeOffer("/en/places/assi-ghat"), routeOffer("/en/places/assi-ghat"));
  const seen = new Set(["assi-ghat", "sarnath", "kaal-bhairav", "durga-kund", "namo-ghat", "tulsi-ghat", "kedar-ghat", "ramnagar-fort", "manikarnika-ghat"].map((id) => routeOffer(`/en/places/${id}`)));
  assert.deepEqual([...seen].sort(), [...OFFERS].sort());
  assert.ok(OFFERS.includes(routeOffer("")) && OFFERS.includes(routeOffer("/en")));
});

test("only active offers are shown: Scapia on every page while it is the only one", () => {
  assert.deepEqual([...ACTIVE_OFFERS], ["scapia"]);
  for (const p of ["/en/guides/how-to-reach-varanasi", "/hi/guides/flights-to-varanasi", "/ta/places/assi-ghat", "/en", "", "/bn/itineraries"]) {
    assert.ok(ACTIVE_OFFERS.includes(pickOffer(p)), p);
    assert.equal(pickOffer(p), "scapia", p);
  }
});
