/**
 * Marks a screen that must not load Google ads: error and not-found pages, which have no
 * publisher content (Google: no ads on screens "without publisher-content"). The paths in
 * lib/ads.ts → NO_AD_PATHS cannot cover these, because a 404 keeps the URL that was asked for.
 * components/ui/AdSense.tsx looks for this marker just before it would add the script.
 */
export default function NoAds() {
  return <div data-no-ads="" hidden />;
}
