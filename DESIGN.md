# DESIGN.md — Kashi: The City of Light

## Concept
A single night-to-dawn on the Ganga. The visitor arrives in pre-dawn darkness (hero),
lights a diya, and as they scroll the sky warms — indigo → violet → saffron → gold — until
the Ganga Aarti blazes at the end. Every section is a step toward light. Slow, reverent, alive.

Mood words: sacred · ancient · glowing · unhurried · all-embracing. Never: flashy, corporate, "travel-deal".

## Color tokens
| Token | Hex | Use |
|---|---|---|
| `--kashi-night` | #0B0A14 | page background (top) |
| `--kashi-indigo` | #1C1B3A | section backgrounds |
| `--kashi-ganga` | #23415A | water, cool accents |
| `--kashi-ash` | #D9D4C7 | body text on dark |
| `--kashi-white` | #F6F1E7 | headings |
| `--kashi-saffron` | #E0782A | primary accent, CTAs |
| `--kashi-marigold` | #F2A93B | highlights, hover |
| `--kashi-diya` | #FFD27A | glow, gold text |
| `--kashi-rudraksha` | #5A3A2E | dividers, cards |
| `--kashi-vermilion` | #B8322A | sparse emphasis only |

Rule: ~80% dark, ~15% ash/white, ~5% saffron/gold. Gold is light, not paint — use it as glow, not fill.
**Glow is for the light moments only** (polish pass 2026-11-30): the hero H1 and diyas, the Aarti finale, the festival month lamps and the sound toggle when on. Section headings, the logo, buttons, cards, photo frames and menus never glow; depth comes from surface steps and hairlines, menus use a plain dark shadow.
Background gradient is bound to scroll progress (see Motion).

## Typography
- Display (Devanagari): **Tiro Devanagari Hindi** or **Yatra One** for hero/section titles.
- Display (Latin): **Cormorant Garamond** (600/700) — tall, serif, temple-carved feel.
- Body: **Inter** or **Noto Sans** at 17–18px, line-height 1.7.
- Regional scripts: the matching **Noto Sans/Serif** family per locale, subset-loaded.
- Every H1/H2 shows a bilingual pair: primary in active locale, secondary small caps in English (or Hindi when locale is English).
- Scale: H1 clamp(2.8rem, 7vw, 6.5rem) · H2 clamp(2rem, 4vw, 3.5rem) · H3 1.5rem.
- Letter-spacing on Latin display: 0.02em. Never all-caps for Indic scripts.
- Small labels (fact strips, glance tiles, "Sources", "In this guide", footer headings, status legends) are sentence case, 12px, weight 500, normal tracking — no uppercase tracked labels in any locale. Italic only for transliterations; quotes and emphasis use colour or the display face.

## Layout & spacing
- Max content width 1280px; sections have generous vertical space (min 20vh top/bottom).
- 12-column grid desktop, 4-column mobile. Cards use 3:4 portrait ratio (temple-door proportion).
- Section dividers: a thin gold line with a small diya/lotus glyph centered, not plain `<hr>`.
- Corners: subtle 12px radius; arches (border-top-radius 50%) allowed on hero image frames.

## Iconography & texture
- Line icons, 1.5px stroke, gold. Custom glyphs: diya, lotus, trishul, dharma-chakra, khanda, crescent, cross, ektara.
- Faint grain/noise overlay (opacity 0.04) on dark backgrounds; subtle water-caustic pattern on Ganga sections.
- Photography: dusk/dawn, smoke, lamps, silhouettes. Avoid harsh midday shots.

## Motion system
| Moment | Behaviour |
|---|---|
| Page load | ~~Black screen → diya → reveal~~ Removed 2026-10-08: the dark intro held the first viewport for 1.8 s (PageSpeed mobile 75). The hero paints at once; the secondary lines rise after the title. |
| Hero | R3F scene: dozens of floating diyas on gently rippling water, soft bloom, parallax on mouse. Text paints instantly. |
| Scroll | Body background gradient interpolates night→dawn→gold by `scrollProgress` (GSAP ScrollTrigger scrub) |
| Section enter | Headings: SplitText char reveal from below with slight blur→sharp (0.8s, `power3.out`) |
| Cards | Stagger fade-up 60px, 0.08s apart; hover (desktop): gold border, slightly raised surface, 2px lift, 0.3s — no glow, no photo zoom |
| Day-in-Kashi timeline | Pinned scene, horizontal scrub through dawn (Assi) → noon (galis) → dusk (Dashashwamedh aarti); lamps ignite as progress hits marks |
| Section transitions | SVG ripple mask wipe (water) between major sections |
| Cursor (desktop only) | Soft incense-smoke trail (canvas, low alpha), disabled on touch & reduced-motion |
| Aarti finale | Flames flicker (noise-driven scale/opacity), bell sound cue if audio enabled |

Easing: `power3.out` for entrances, `expo.inOut` for wipes. Durations 0.6–1.2s. Nothing snaps.
`prefers-reduced-motion: reduce` → no scrub effects, no 3D, no cursor trail; simple 300ms fades only.

## Sound (optional layer)
Muted by default. Floating toggle bottom-right (bell glyph). Ambient: distant temple bells,
river water, faint conch. Fade in over 2s; never above -18 dB. Persist choice in localStorage.

## Components
- **Language switcher**: top-right, shows script sample of each language (नमस्ते / வணக்கம் / নমস্কার …), 12+1 entries, keyboard navigable.
- **Food card**: one quiet meta line (type in gold · price · the green veg mark), not a row of pills.
- **Chips** are 12px minimum (never 11px), no letter-spacing. **Itinerary card**: the day count is a quiet dark label on the photo, the stops one muted line (Assi Ghat · Kashi Vishwanath · …). **Progress bars** are solid saffron, never a hue gradient.
- **Place card**: image (arch frame), name bilingual, faith badge(s), "best time" chip, → detail modal with map pin, story, tips.
- **Project card**: status badge (Completed = gold, Under construction = saffron with a steady dot, Announced = ash outline; nothing loops), agency, timeline, source links.
- **Faith tiles**: 7 equal tiles, each with its glyph, one-line essence, key sites in Kashi. Equal size, equal weight, alphabetical or by antiquity — never by "importance".
- **Itinerary strips**: 1 / 2 / 3-day tabs, timeline with sunrise/sunset markers.
- **Map**: dark Leaflet tiles (CartoDB Dark Matter), gold custom pins, cluster at low zoom, filter by faith/type.
- **Visual detail page** (places first, 2026-10-11; festivals/projects to follow): a wide photo hero with the bilingual H1, faith chips and type chip over a bottom gradient (arch-topped inside the content width from 1024 px, full-bleed below); an icon **fact strip** (timings · entry · time needed · best time); a one-sentence lead; a **gallery strip** (scroll-snap, 4:3 frames, lightbox on tap); **glance tiles** (crowd, photography, dress, best months, nearest listed place, festivals here); tips with a lamp icon; the long prose behind a native "Read the full story" disclosure; **distance cards** (station, airport, Godowlia: icon, km, rough minutes); related places and prev/next as photo tiles. Icons are the shared 24 px line sprite (`components/ui/Icon.tsx`), gold, never filled. Festival pages add the date line in the hero and a fact strip (lunar date · months · where · last held); project pages a fact strip (status · cost · progress · last verified), a vertical **milestone** list (gold dots, the pending step hollow) under a saffron progress bar, the map and distance cards. Listing pages open with a **photo band** of four arch tiles. No `filter`, `backdrop-filter` or transform animation in the first viewport (see PROGRESS 2026-10-11: each costs 0.3–0.5 s of first paint in software-rendered Chrome).

## Voice & copy
Short, lyrical, respectful. Present tense. Example H1:
> **काशी — जो इतिहास से भी पुरानी है**
> *Kashi — older than history itself*

Avoid superlatives like "best", "top 10". Prefer "the ghat where the city wakes".
