// Checks lib/lastmod.generated.json (scripts/gen-lastmod.mjs): real per-locale change dates
// for the sitemap. Runs the generator first, so it needs a full git checkout.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const shallow = execFileSync("git", ["-C", root, "rev-parse", "--is-shallow-repository"], { encoding: "utf8" }).trim() !== "false";
execFileSync("node", [join(root, "scripts/gen-lastmod.mjs")], { stdio: "ignore" });
const map = JSON.parse(readFileSync(join(root, "lib/lastmod.generated.json"), "utf8"));
const LOCALES = ["hi", "en", "ta", "te", "kn", "ml", "bn", "or", "as", "mr", "gu", "pa", "sa"];
const REGIONAL_INDEXED = "2026-11-06T04:44:24.000Z";

test("every page in every locale has a date", { skip: shallow && "shallow checkout" }, () => {
  for (const p of ["", "/places", "/places/namo-ghat", "/festivals/dev-deepawali", "/guides/varanasi-ropeway", "/itineraries/2-day", "/about"]) {
    for (const l of LOCALES) assert.match(map[p]?.[l] ?? "", /^\d{4}-\d\d-\d\dT/, `${l}${p}`);
  }
});

test("regional pages never date before they became indexable", { skip: shallow && "shallow checkout" }, () => {
  for (const [p, byLocale] of Object.entries(map)) {
    for (const [l, d] of Object.entries(byLocale)) if (l !== "en" && l !== "hi") assert.ok(d >= REGIONAL_INDEXED, `${l}${p} ${d}`);
  }
});

test("dates vary between pages (not one build time for all)", { skip: shallow && "shallow checkout" }, () => {
  const days = new Set(Object.values(map).flatMap((v) => Object.values(v).map((d) => d.slice(0, 10))));
  assert.ok(days.size >= 5, `only ${days.size} distinct days`);
});

test("a listing is never older than the newest page it lists", { skip: shallow && "shallow checkout" }, () => {
  for (const l of LOCALES) {
    const newest = Object.entries(map).filter(([p]) => p.startsWith("/places/")).map(([, v]) => v[l]).sort().at(-1);
    assert.equal(map["/places"][l], newest, l);
    assert.ok(map[""][l] >= newest, l);
  }
});
