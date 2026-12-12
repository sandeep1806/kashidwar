# TRANSLATION_REVIEW.md

All non-English, non-Hindi strings were machine-generated in one pass on 2026-09-25 and have **not** been reviewed by a native speaker. Hindi UI strings were written first-hand but should also be read by a native speaker. Priorities below.

## How the languages are wired
- `messages/<locale>.json` — every UI string (190 keys, identical structure in all 13 files; `lib/i18n/request.ts` deep-merges each locale over English so a missing key never breaks a page).
- `content/*.json` — place / project / festival / food / itinerary prose. English is the base; `i18n.hi` overrides exist for **all** entries. Regional locales have translated place and festival summaries; other prose falls back to English with a localized note (see Priority 3).
- Place, festival and food **names** show the original Devanagari + the Latin transliteration in every non-Devanagari locale (per PROMPTS.md Phase 7). Regional-script transliterations are not provided yet.

## Priority 1 — religious and sacred terms (every locale)
| Key / place | Concern |
|---|---|
| `faiths.tiles.*.translation` | Renderings of the verses: Kāśī Khaṇḍa saying, Tattvārtha Sūtra 5.21, Pāli mettā line, Bismillāh, Kabīr's couplet, Mūl Mantar, John 8:12. A believer of each tradition should confirm tone and terminology. |
| `faiths.tiles.islamic.translation` | "Most Gracious, Most Merciful" wording differs by community; Tamil/Malayalam/Bengali Muslim conventions should be checked. |
| `faiths.tiles.sikh.*`, `places.faiths.sikh` | Use of ਸਿੱਖ / सिख spelling, "Ik Oaṅkār" gloss, honorifics (जी / ਜੀ) — Punjabi file uses honorifics, others do not. |
| `places.types.math`, `monastery` | "Math"/"Vihar" — some locales borrowed the word, some translated; pick one convention per language. |
| `places.faiths.secular` | "Shared heritage" for Bharat Mata Mandir etc.; rendered as साझी विरासत / பொதுப் பாரம்பரியம் / … — check it doesn't read as "secular" in the political sense. |
| `day.scenes.dawn.title` "Subah-e-Banaras" | Transliterated everywhere; confirm spelling conventions per script. |
| Festival names in `content/festivals.json` (`name_hi`) | Dev Deepawali / देव दीपावली, Nag Nathaiya / नाग नथैया etc. — Hindi spellings vary; Ramlila/Ramleela. |

## Priority 2 — whole files needing a native pass
- **Sanskrit (`sa`)**: UI text like "Vande Bharat takes 8 hours" has no idiomatic Sanskrit; several strings are literal. Consider whether Sanskrit should show only the hero, headings and verses with Hindi prose as fallback.
- **Assamese (`as`)**: generated; check ৰ/ৱ usage and vocabulary that may read as Bengali.
- **Odia (`or`)**: generated; check conjuncts and place-name spellings (ଗୋଦୌଲିଆ, ମଣ୍ଡୁଆଡୀହ).
- **Malayalam (`ml`)** and **Tamil (`ta`)**: long words — layout verified visually at 412 px and 1440 px, but chip labels (`places.filters.*`) may wrap; shorter synonyms welcome.
- **Punjabi (`pa`)**: months abbreviations and "ਬੰਗਲੌਰ" vs "ਬੰਗਲੁਰੂ".
- Number formats: Bengali, Odia, Assamese, Gujarati, Marathi and Sanskrit files use native digits in the practical section (২৫ কিমি) while other files use ASCII digits; decide one policy.

## Full regional translation · 2026-10-12
Every page now has its own text in all 13 languages. The remaining English-only content (13 guides, place tips/stories/glance text, projects, food, itineraries, FAQs, About, photo alt text, 31 newer UI strings) was machine-translated on 2026-10-12, one translator agent per language working from the English with the Hindi as a meaning reference and the existing `messages/<locale>.json` and `content/i18n/<locale>.json` as glossary. About 1,486 strings (≈28,000 English words) per language. `node scripts/check-i18n.mjs` reports every locale complete; the "shown in English" note no longer appears in any locale (`lib/proseLocale.ts`).

How it is stored: place/festival/project/food/itinerary text in `content/i18n/entries/<locale>.json` (keyed by kind and id, loaded per locale on demand by `loadEntryTranslations` in `lib/content.ts`; Hindi stays inline as `i18n.hi`); guides in `content/guides/i18n/<locale>.json` (loaded per locale on demand); FAQs as `q_<locale>`/`a_<locale>` in `content/faqs.json`; About as `about.<locale>` in `content/about.json`; alt text in `content/i18n/alt-<locale>.json`.

To translate new content later: `node scripts/check-i18n.mjs <dir>` writes the missing strings per locale as `<dir>/<locale>/<chunk>.json`; translate each into `out-<chunk>.json` with the same keys; then `node scripts/merge-translations.mjs <dir>` and rerun `node scripts/optimize-images.mjs` for alt text.

**Names in each script (2026-10-12):** every place, festival, project and food entry has `names.<locale>` and every itinerary `titles.<locale>` for the nine non-Devanagari locales (ta, te, kn, ml, bn, or, as, gu, pa); `displayName()` in `lib/contentTypes.ts` picks the own-script name, else Hindi for Devanagari locales, else English, with English as the secondary line. Map pins use the same name. Less certain spellings flagged by the translator: Assamese চাৱন (Sawan), and the "Bharat Milap" / "Eid al-Fitr" forms in several scripts.

Still unreviewed by native speakers. The regional locales were `noindex` until 6 Nov 2026, when the owner asked for all 13 to be indexed (lib/seo.ts); a native-speaker read is still worth doing, starting with the pages that get search traffic. Points the translators raised:
- **Brand:** content keeps "Kashidwar" in Latin; `messages/ta|bn|kn.json` write it in script in the About title (காஷித்வார், কাশীদ্বার, ಕಾಶಿದ್ವಾರ್). Pick one.
- **Digits:** all new text uses ASCII digits; `messages/bn.json` (and a few other message files) still use native numerals in some strings.
- **Spellings chosen where the old files disagreed:** ml ഘാട്ട് for ghat (ഘട്ടം means "phase"); as অসী, বনাৰস; or ଅସି; kn ಕ್ಯಾಂಟ್, ಬಸದಿ for Jain temples; ta படித்துறை for ghat in general, "<name> காட்" for a named ghat.
- **Kabir couplet** (Kabir Math story) is written in each script with the translation after it.
- **Times:** Marathi, Sanskrit and some others use time-of-day words with the digits ("संध्याकाळी 6", "सायं 7 वादने") where the English said am/pm.

## Priority 3 — partly translated (superseded by the section above)
- **Translated (2026-09-25, machine, unreviewed):** place `summary` and festival `summary` / `when` / `where` for all 11 regional locales. The sources are `content/i18n/<locale>.json`, merged into `content/i18n/entries/<locale>.json` by `node scripts/merge-i18n.mjs`. Edit the per-locale file, then re-run the script.
- **Still English in regional locales:** place stories, tips and timelines, projects, food, itineraries. These sections show the localized "content shown in English" note (`common.englishNote`).
- Regional-script transliterations of place/festival/food names (e.g. காசி விஸ்வநாத் கோயில்). Add as `name_<locale>` fields if wanted; `Places.tsx` would need to prefer them.
- Photo alt text: English and Hindi are in `scripts/image-picks.json`; the 11 regional locales are machine-translated in `content/i18n/alt-<locale>.json` (unreviewed). Re-run `node scripts/optimize-images.mjs` after editing them.

## Priority 1b — terms flagged by the translators (content prose)
**Every regional locale**
| Term | Concern |
|---|---|
| Ravidas, "a cobbler by caste" | Caste-sensitive. Chosen words: ta சாதியால் காலணி தைப்பவர், te కులరీత్యా చెప్పులు కుట్టే, kn ಜಾತಿಯಿಂದ ಚಮ್ಮಾರ, ml ചെരുപ്പുപണിക്കാരൻ, bn/or চর্মকার / ଚର୍ମକାର, pa ਜਾਤ ਤੋਂ ਮੋਚੀ, sa उपानत्कारः. Ravidassia usage prefers ਗੁਰੂ ਰਵਿਦਾਸ ਜੀ and ਪ੍ਰਕਾਸ਼ ਪੁਰਬ; pa currently says ਸੰਤ ਰਵਿਦਾਸ ਜੀ / ਜਨਮ ਦਿਹਾੜਾ. Consider rewording the English source itself. |
| Lunar month names | Transliterated from Hindi forms (Kartik, Jyeshtha, Shravan, Phalgun). Regional calendars differ: pa ਕੱਤਕ/ਜੇਠ/ਸਾਵਣ/ਫੱਗਣ; ta solar months (கார்த்திகை) not used; gu/mr month naming differs. |
| Jain kalyanakas | Conception / birth / renunciation rendered as garbha / janma / diksha (te, kn, ml, bn, or); ta கருவுறுதல்/பிறப்பு/துறவு; pa ਦੀਖਿਆ (ਤਿਆਗ). Check Shwetambar vs Digambar usage. ta uses ஜைனர் rather than சமணர்; kn uses ಬಸದಿ. |
| Muharram procession | Mourning words chosen deliberately: ml വിലാപയാത്ര, bn মিছিল, or ଜୁଲୁସ, sa शोकयात्रा (not शोभायात्रा). Check spelling of Imam Husain, Ashura, Imambara, Shawwal. |
| Christian terms | Advent (ta திருவருகைக் காலம், te ఆగమన కాలం, kn ಆಗಮನ ಕಾಲ, ml ആഗമനകാലം, bn আগমনকাল, pa ਆਗਮਨ), chaplain (transliterated / pa ਪਾਦਰੀ), congregation (pa ਕਲੀਸਿਯਾ), St. Mary's (ta புனித மரியாள்). Catholic vs Protestant usage. |
| Sikh terms | "Bari Sangat" spelled Badi in ml/bn/or and Bari in ta/te/kn. pa: ਸ੍ਰੀ ਗੁਰੂ ਗ੍ਰੰਥ ਸਾਹਿਬ ਜੀ, ਭੋਗ ਪੈਂਦਾ ਹੈ, ਬੰਦਗੀ ਕੀਤੀ, ਵਿਚਾਰ-ਚਰਚਾ (alt. ਗੋਸ਼ਟੀ). Hymn terms: पद vs शबद/बाणी (mr, gu). Kabir: pa plain ਕਬੀਰ, Sikh usage ਭਗਤ ਕਬੀਰ ਜੀ. |
| Buddhist terms | Mahaparinirvana; relics as धातवः / ధాతువులు / ಧಾತು ಅವಶೇಷಗಳು / புனிதச் சின்னங்கள். |
| Manikarnika, "to die in Kashi" | bn/or use the gentler দেহত্যাগ / ଦେହତ୍ୟାଗ; ml keeps the plain verb. Pick one tone. |
| Transliterations | Visheshwarganj, Nichibagh, Nati Imli, Khidkiya Ghat, Sonwa Mandap, Tap Asthan, Beni Madhav ka Dharahara, Kosetsu Nosu, Lahartara, Rani Bhabani, Kanwariya, Sawan Somvar, thekua, sewaiyan (bn uses সেমাই). Assamese spellings of several names. kn writes ರಾಮ್‌ನಗರ್ to avoid confusion with Ramanagara. |
| Loanwords and coinages | Louvred doors (paraphrased in most files), spire, relief map, ochre, corridor (pa ਕੋਰੀਡੋਰ, sa वीथिकापथः). Sanskrit coinages: मस्जिद्-भवनम्, चर्च-भवनम्, आरक्षिप्रमुखः, हेलिकॉप्टर-अवतरणस्थलम्, ध्वनिविस्तारकयन्त्राणि, सैन्यनिवेशः; "ghat" as घट्टः in compounds. |
| Small meaning shifts | Sarnath "43 metres of brick" became "43 metres tall" in ml/bn/or. "Play through the night for free" is ambiguous in English and kept ambiguous. Bharat Mata "no deity" became "no idol" in te/kn. mr/gu: "million" as ten lakh; अविभाजित used instead of अखंड भारत. |
| Source fix | Bari Sangat's Guru Gobind Singh line now says he came in 1670 as a child, on the way from Patna to the Punjab. Regional files still say only "visited in 1670", which is correct but shorter. |

## Priority 1c — photo alt text terms flagged by the translators
| Locale | Check |
|---|---|
| ta | தசாஸ்வமேத் காட் and the mix of காட் / படித்துறை; சமணக் கோயில் for Jain temple; மலைய்யோ, தமாட்டர் சாட், லௌங்லதா, கேன்ட் |
| te | ఠండాయి; డ్రైఫ్రూట్స్ for "nuts"; గోయింద్‌వాల్ బావోలీ సాహిబ్; ఉబ్బెత్తు పటం (relief map) |
| kn | ಬಸದಿ vs ದೇವಾಲಯ for Jain temples; ಕ್ಯಾಥೊಲಿಕ್ ಪ್ರಧಾನಾಲಯ; ಉಬ್ಬು ನಕ್ಷೆ; ಗೋಇಂದವಾಲ್ |
| ml | Bharat Mata relief-map phrasing; താസിയ; പരിപ്പുകൾ for "nuts"; കാന്റ് |
| bn | ধামেক vs धमेख; টমাটর চাট kept as the dish name; কুলহড় vs ভাঁড় |
| or | ଲଉଙ୍ଗଲତା, ସୋନୱା ମଣ୍ଡପ, ଗୋଇନ୍ଦୱାଲ; ଉଠାଣିଆ ଭାବେ ଖୋଦିତ for "in relief"; କ୍ୟାଣ୍ଟୋନମେଣ୍ଟ |
| as | সীৰ গোবৰ্ধনপুৰ (স vs ছ); চাহিব vs ছাহিব; দোলা for palanquin; উচ্চাৱচ মানচিত্ৰ |
| mr | ताजिया vs the more common ताबूत; मोहरम; संगममसाठी; वालुकाश्म for sandstone |
| gu | રેતિયો પથ્થર; ઓટલા; મોહરમ / તાજિયો; સબ્જી (Gujarati usually says શાક) |
| pa | ਸ੍ਰੀ ਗੁਰੂ ਨਾਨਕ ਦੇਵ ਜੀ, ਸ੍ਰੀ ਗੁਰੂ ਰਵਿਦਾਸ ਜੀ, ਭਗਤ ਕਬੀਰ ਜੀ; ਮੰਦਰ for the Guru Ravidas Janam Asthan; ਨਾਮ-ਫੱਟਾ |
| sa | घट्ट for ghat; मस्जिद् case forms; वयनयन्त्र (loom); नदीविहारनौका (cruise ship); महागिरिजागृहम् (cathedral); mixed Hindi food words |
| all (gurudwara photos, labels) | Patna spellings (ta/te பாட்னா/పాట్నా, mr पाटणा vs the shrine's official पटना); Assamese চাহিব for Sahib; Singh as सिंह/सिंग; pa ਖੰਡੇ ਵਾਲਾ; Sanskrit label phrasing न वाराणस्यां गृहीतम्; Odia chip vs alt wording differ |
| all | Nag Nathaiya, Sonwa Mandap, Seer Goverdhanpur, Mulagandha Kuti Vihar, Rangbhari spellings; "St. Mary's" transliterated vs a local word for saint |

## Priority 1d — detail-page titles and labels (messages `meta.*Title`, `page.*`)
Machine-translated 2026-09-25. Check: ta படித்துறைகள் vs காட்கள் for ghats; te ముఖపుట (Home); ml മുഖപ്പേജ്; bn প্রথম পাতা, বেনারস; as loanwords জংচন, ষ্টেচন, কেণ্ট, মেপছ, অ'পেনষ্ট্ৰীটমেপ; or ପର୍ବପର୍ବାଣି, ଦିନିଆ; mr आराखडा (itinerary), कँट; gu હવાઈમથક and the ungendered placeTitle; pa ਗਾਈਡ in the home title; sa — the whole namespace (घट्टाः, polite imperatives, जंक्शन). Godowlia's spelling in every script. Read each `placeTitle` with a real `{type}` filled in.

## Priority 1e — strings added in the live-QA pass
- `meta.festivalTitleTbc` (festival title when this year's date is unconfirmed; must not mention a year): mr uses the gender-neutral "वाराणसीतील {name} — केव्हा आणि काय घडते"; ta/pa say "comes" rather than "falls"; ml is a looser rendering; sa phrasing.
- `page.fromHub` now says "in a straight line" in every locale (ta நேர்கோட்டில், te సరళరేఖలో, kn ನೇರ ರೇಖೆಯಲ್ಲಿ, ml നേർരേഖയിൽ, bn সরলরেখায়, or ସିଧା ରେଖାରେ, as পোন ৰেখাত, mr सरळ रेषेत, gu સીધી રેખામાં, pa ਸਿੱਧੀ ਲਕੀਰ ਵਿੱਚ, sa ऋजुरेखया).

## Priority 1f — festival date labels (`page.dateNext`, `dateNow`, `dateExpected`, `dateLastHeld`, `nextUp`)
kn/pa "Next" follows Hindi अगली बार (ಮುಂದಿನ ಬಾರಿ, ਅਗਲੀ ਵਾਰ); mr/pa masculine forms (येणारा, ਆਉਣ ਵਾਲਾ, ਚੱਲ ਰਿਹਾ ਹੈ); suffixes joined to {year} (`{year}లో`, `{year}ರಲ್ಲಿ`, `{year}-ൽ`, `{year}-এ`, `{year}ରେ`, `{year}ত`, `{year}માં`); sa "सम्प्रति प्रचलति", "तिथिः अद्यापि न उद्घोषिता". Sanskrit dates use Intl's sa-IN format (२४ नवंबरमासः २०२६).

## Locale ↔ font check
Fonts load per script via `lib/fonts.ts`. Language names in the switcher and footer use tiny per-script Noto Sans subsets (`lib/fonts/lang/`, built by `scripts/lang-fonts/build.py`); rebuild them if a native name or greeting in `lib/i18n/locales.ts` changes (the build check fails otherwise). Verses in Gurmukhi, Arabic and Greek inside the Faiths tiles render with system fonts on locales that don't load those scripts; if they look wrong on a target device, add `preload: false` subset faces for `gurmukhi` and an Arabic Noto face.

## Added 2026-09-27 (QA pass)
- `common.seeAll` ("See all") and `common.showAllCount` ("Show all {count}") in all 13 locales, written without a native reviewer. Check the plural/counter forms in bn (টি), as (টা) and ml (എണ്ണവും).
- `places.filters.hindu` reuses each locale's existing `places.faiths.hindu`.

## Added 2026-10-07 (weekly content review — projects)
- `content/projects.json`: English and Hindi `summary`/`timeline` rewritten for `varanasi-ropeway`, `ganjari-cricket-stadium` and `heritage-corridors-parks`; `lastVerified` moved for seven entries. Projects carry Hindi prose only (no `i18n.<locale>` blocks for the other 11 locales), so there is nothing further to translate; regional photo alt text (`content/i18n/alt-*.json`) is unchanged.

## Added 2026-10-07 (nine new places, two listing pages)
- `content/places.json`: new entries `chet-singh-ghat`, `tulsi-ghat`, `scindia-ghat`, `lalita-ghat`, `harishchandra-ghat`, `kedar-ghat`, `man-mandir-ghat`, `darbhanga-ghat`, `annapurna-mandir` have English and Hindi prose only. The 11 regional locales (`content/i18n/<locale>.json` → `places.<id>.summary`) need summaries; until then they show English with the note. Hindi terms to check: स्वयंभू, अन्नक्षेत्र, श्मशान (used plainly, no euphemism), ध्रुपद मेला.
- `messages/<locale>.json` → `places.ghatsTitle`, `places.templesTitle`, `places.allGhats`, `places.allTemples` written without a native reviewer in all 11 regional locales (`ghatsIntro`/`templesIntro` exist in en and hi only and fall back to English elsewhere). Tamil uses படித்துறை for ghat; Telugu/Kannada/Malayalam transliterate ఘాట్/ಘಾಟ್/ഘാട്ട് — confirm the preferred regional word.
- **Visual place pages (2026-10-11):** the new UI strings under `page.glance.*`, `page.gallery.*` and `page.readStory` were written in one pass for all 11 regional locales and Sanskrit; a native speaker should check especially the dress-code labels (`dressLevel.covered` = shoulders/knees/head covered as the shrine requires), `crowdLevel.very-busy`, and whether "auto" (auto-rickshaw) is the usual word in each language. The free-text glance values in `content/places.json` (`glance.timings`, `entry`, `duration`, `season`) exist in English and Hindi only; regional locales show English.
- **Home page (2026-10-11):** the one-line section leads `places|projects|festivals|food|itineraries|practical|faiths|day.lead`, plus `projects.cost`, `projects.progress` ("{n}% built"), `food.price`, `food.priceNote`, were written in one pass for all regional locales; the old `intro` strings are unchanged (listing pages and meta descriptions).
- **Festival and project pages (2026-10-11):** `festivals.monthsLabel`, `projects.progressLabel`, `projects.milestones` added in one pass for all locales.
- **New places (2026-10-12):** `vishalakshi-temple`, `nepali-mandir`, `ganga-mahal-ghat` have English and Hindi only; add regional summaries to `content/i18n/<locale>.json` and rerun `node scripts/merge-i18n.mjs`.
- Alt text for the 58 gallery photos added on 2026-10-11 (`scripts/image-picks.json`, keys `places/<id>#2`…) is English and Hindi only; add regional lines to `content/i18n/alt-<locale>.json` and rerun `node scripts/optimize-images.mjs places`.
- Photo alt text for the seven new place photos (`scripts/image-picks.json` → `places/chet-singh-ghat`, `tulsi-ghat`, `scindia-ghat`, `lalita-ghat`, `kedar-ghat`, `man-mandir-ghat`, `darbhanga-ghat`) exists in English and Hindi only; add the regional lines to `content/i18n/alt-<locale>.json` and rerun `node scripts/optimize-images.mjs places`.

## Added 2026-11-02 (monthly content review — full)
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `projects.kashi-tamil-sangamam.summary` and `.timeline`, and `festivals.kashi-tamil-sangamam-festival.summary` and `.when`: the English and Hindi now name the fifth edition (28 November – 12 December 2026, Thirukkural theme); the regional text still says the 2026 edition is not announced. Not edited by the review (regional entries are outside its scope).
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `projects.ganjari-cricket-stadium.summary` and `.timeline`: English and Hindi now say the planned October 2026 inauguration did not take place and no new date is announced; the regional text still gives "construction targeted for 15 October 2026, opening expected late 2026".
- `content/guides/i18n/<locale>.json` → `varanasi-ropeway`: the second paragraph of "status", the whole "fares" section (body and three list items) and the fare fact were re-translated in one pass (UP government fares as reported, ₹10–₹50, Kashi Smart Pass 20% off).
- `content/guides/i18n/<locale>.json` → `ganga-aarti-varanasi`, section "monsoon-and-floods", first paragraph: one sentence appended in each locale (rooftop aarti from 17 August 2026, back on its platform on 20 October after 64 days).
- `content/guides/i18n/<locale>.json` → the new guide `kashi-tamil-sangamam-2026` (all 11 locales), and in `varanasi-air-show-2026` the new first section `what-happened` plus the past-tense description, lead, two facts and two FAQ answers: written in one pass without a native reviewer. Check the transliteration of the theme "Thirukkural Payilvom – Thirukkural Abhyas Karen" in each script, and the Sanskrit words used for "portal", "website" and "register".

## Thin-page expansion and editorial policy · 2026-11-06

New visitor sections (`details`) and tips for 18 festivals, 14 projects and 18 places, the new "How we make content" page (`content/editorial.json`), and corrected summaries (Maha Shivratri, Ramnagar Ramlila, Christmas, Bharat Milap, Ganga cruise, ring road, Sarnath, Ganjari, Ravidas Janmasthan, Chunar, Sankat Mochan hours) were machine-translated into all 11 regional locales and are unreviewed. Points the translators raised:
- **Secondary titles:** `editorial.titleSecondary` stays Hindi in every regional locale, like `about` and `privacy`.
- **Acronyms:** new text keeps UNESCO, NHAI, BCCI etc. in Latin script; older entries spell some in script (யுனெஸ்கோ, ಯುನೆಸ್ಕೋ, यूनेस्को, ਯੂਨੈਸਕੋ). Pick one per locale.
- **Christian terms** (Midnight Mass, crib) and **new name spellings** (Dedhsi Pul, Lalkuti, Thatheri, Sonwa Mandap, Tavernier, Bisheshwarganj) need a native read in every locale.
- **Spelling splits inside a locale:** ml ഘാട്ട്/ഘട്ട്, as অসী/অস্সী, bn বনারস/বানারস.

## Added 2026-11-10 (daily content review — places, quarter 1)
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `places.chaukhandi-stupa.summary`: English and Hindi now add a sentence on Sarnath's July 2026 UNESCO World Heritage inscription (the Ancient Buddhist Site of Sarnath, India's 45th property, covering this stupa and the nearby archaeological remains); the regional summaries do not yet mention it. Not edited by this review (regional entries are outside its scope).
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `places.batuk-bhairav.glance.timings`: English and Hindi now read "05:00–22:30, open through the day" (confirmed against kashi.gov.in, no midday break); the regional text still hedges with "some listings show a midday closure". Not edited by this review.

## Added 2026-11-12 (daily content review — places, quarter 3)
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `places.manikarnika-ghat.tips`: English and Hindi gained a new sixth tip noting the government redevelopment project widening the lane between Manikarnika and Scindia ghats since January 2026 (construction barriers, changed walking routes). The regional `tips` arrays still have only the original five items. Not edited by this review (regional entries are outside its scope).
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `places.pishach-mochan.tips`: English and Hindi gained a new fourth tip on the municipal corporation's September 2026 plan to add CCTV cameras, lighting and an open-air gym around the kund. The regional `tips` arrays still have only the original three items. Not edited by this review (regional entries are outside its scope).

## Added 2026-11-16 (daily content review — festivals)
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `festivals.ganga-mahotsav.summary`, `.where` and `.tips`: English and Hindi now say the 2026 dates (20–23 November) and venue (Namo Ghat) are confirmed by the state government, not proposed, and that the stage is given mainly to local artists. The regional text still says the dates are a proposal and names Rajghat as the 2026 venue. Not edited by this review (regional entries are outside its scope).
- `content/guides/i18n/<locale>.json` (all 11 regional locales) → guide `ganga-mahotsav-2026`: title, description, lead, both `facts` chips (Dates, Where), sections `dates-2026` and `where`, the `plan` list, and both FAQ answers about when/where the festival is held were rewritten in English and Hindi (confirmed 20–23 Nov at Namo Ghat, replacing "proposed… Rajghat"); `event.location`/`lat`/`lng` also changed. Not translated into the 11 regional locales this run — they still read "proposed" and name Rajghat. Needs a full pass before 20 Nov if possible, since this is the guide's whole premise.
- `content/guides/i18n/<locale>.json` (all 11 regional locales) → guide `dev-deepawali-2026`: section `crowds-and-safety` gained two new paragraphs (10 zones/21 sectors/36 sub-sectors, 27 watch towers, anti-Romeo squads, 7 outer diversion points, and the first-time two-way boat-lane system Namo Ghat–Assi Ghat), section `etiquette-and-related`'s Ganga Mahotsav paragraph and one FAQ answer were updated from "proposed" to "confirmed, Namo Ghat". Not translated into the 11 regional locales this run.

## Added 2026-11-20 (daily content review — places, quarter 4)
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `places.sarnath-museum.glance.timings` and `places.sarnath.glance.timings`: English and Hindi now give the museum hours as a plain "09:00–17:00, closed Fri" (confirmed against the ASI Sarnath Circle visitor page), dropping the "some government listings say 10:00" / "sources differ" hedge. The regional text still carries the old hedged wording. Not edited by this review (regional entries are outside its scope).
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `places.swarved-mahamandir.tips`: English and Hindi gained a third tip noting the trust is building a 135-foot statue of Sadguru Sadafaldeo Ji Maharaj nearby (confirmed on swarvedmahamandir.org). The regional `tips` arrays still have only the original two items. Not edited by this review (regional entries are outside its scope).

## Added 2026-11-23 (daily content review — festivals)
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `festivals.dev-deepawali.summary`: fixed a factual error — English and Hindi no longer say the Ganga Mahotsav "concludes the same evening" as Dev Deepawali (2026: Mahotsav ran 20–23 Nov, Dev Deepawali is 24 Nov, a separate day); now say it runs on the ghats in the evenings just before. The regional summaries still carry the old, incorrect sentence. Not edited by this review (regional entries are outside its scope).
- `content/details/<locale>.json` (all 13 locales, since `details` has no regional files at all) → `festivals.dev-deepawali`: English and Hindi sections "What happens on the ghats", "Watching from a boat" and "Traffic, crowds and getting back" gained 2026-confirmed facts — the 2,100-drone show (Rajghat–Namo Ghat), the laser/firework show confirmed for Chet Singh Ghat and the Kashi Vishwanath Dham ghat, the 7.5 km two-way boat lane (Namo Ghat–Assi Ghat, floating jetties, minors barred from operating boats), and security numbers (10 zones/21 sectors/36 sub-sectors, 27 watch towers, 4,500+ police, 25+ IPS, 9 NDRF teams). `content/details/<locale>.json` for the other 11 locales does not exist yet (the review brief lists it as "not edited" even if present); no regional file to update.

## Added 2026-11-25 (daily content review — places, quarter 2)
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `places.sarnath-monasteries.summary`: English and Hindi gained a closing sentence noting that UNESCO inscribed the adjoining Ancient Buddhist Site of Sarnath (excavated remains + Chaukhandi Stupa) as India's 45th World Heritage Site in July 2026, and that the international temples stand just outside that protected core (confirmed: News on Air / PMO / UNESCO decision 48 COM 8B.17). The regional summaries still end at the Chinese temple sentence, with no mention of the inscription. Not edited by this review (regional entries are outside its scope). This fact is also missing from the `sarnath` (Dhamek Stupa) and `chaukhandi-stupa` place entries themselves, which are the actual inscribed sites but were not in this run's quarter — flagged under "Needs a human look" in this run's PR summary for a future `places`/`projects`/`developments` run.


## Added 2026-12-02 (regional catch-up for daily-review additions)
- `content/guides/i18n/<locale>.json` (10 regional locales; ta already had it) → new guide `dev-deepawali-2027`, all 55 strings, and `content/i18n/entries/<locale>.json` (all 11) → `seoTitle`/`seoDescription` of kaal-bhairav, chet-singh-ghat, kedar-ghat, annapurna-mandir, ganga-mahal-ghat, hanuman-ghat, lolark-kund and sarnath-deer-park: machine-translated in one pass, unreviewed. Points the translators raised: Diwali is given as Kartik Amavasya in every locale (Marathi and Bengali regional calendars name that new moon Ashvin); opening hours keep the English 24-hour format (05:00–21:30) where Hindi wrote "5 बजे"; Annapurna Mandir is "temple" (ఆలయం / ക്ഷേത്രം / கோயில்) in te/ml/ta, ಮಂದಿರ in kn.

## Regional catch-up · 2026-12-02
Every regional string whose English source had changed since it was translated (found from git history, ta as reference) was re-translated in all 11 locales, machine-generated and unreviewed: entries `festivals.dev-deepawali.summary`, `festivals.ganga-mahotsav` (summary, where, tips), `festivals.kashi-tamil-sangamam-festival` (summary, when), `places.batuk-bhairav/sarnath/sarnath-museum/sarnath-deer-park` glance timings/entry, `places.sarnath-monasteries.summary` (UNESCO 2026), `projects.ganjari-cricket-stadium/kashi-tamil-sangamam/varanasi-ropeway` summaries; guides `ganga-mahotsav-2026` (title, description, lead, 2 facts, 3 sections, 2 FAQs), `varanasi-ropeway` (lead, 2 sections, 1 FAQ), `kashi-vishwanath-darshan` (lead, 2 sections, 2 FAQs), `dev-deepawali-2026` (1 section, 1 FAQ), `flights-to-varanasi` (1 section, incl. the new Easy Connect item), `varanasi-airport` (1 section), `varanasi-to-sarnath` (title, description); details `places.namo-ghat` §3–4 and `festivals.dev-deepawali` §2–4. This resolves the stale-regional items listed above from 10 Nov to 25 Nov. Points raised: as uses অস্সী in entries but অসী in guides/details (kept per file); "4.3 million" written as "4.3 दशलक्ष (43 लाख)" in mr/gu/as.

## Namo Ghat page expansion · 2026-12-02
`content/details/<locale>.json` → `places.namo-ghat` (all 11 regional locales) now has the same 6 sections as English and Hindi: "when it was built" (inauguration 15 Nov 2024), "timings and aarti time", "where is Namo Ghat", facilities, events (aarti sentence moved to the timings section), and "distance from Namo Ghat" (OpenStreetMap road distances); `content/i18n/entries/<locale>.json` → `places.namo-ghat.seoDescription`. Machine-translated, unreviewed; unchanged sections reuse the existing wording. Every number was checked against the English. BHU and OpenStreetMap are kept in Latin script in as/mr/gu; times stay in the 24-hour format.

## Kashi Tamil Sangamam opening + Mahamrityunjay temple · 2026-12-02
- `content/guides/i18n/<locale>.json` → `kashi-tamil-sangamam-2026` (all 11 regional locales): title, description, lead, the "Where" fact, both paragraphs of the venue section, FAQ answers 1, 6 and 10, and a new FAQ 3 ("Can I still register?"), inserted at the same position as in English. `content/i18n/entries/<locale>.json` → `projects.kashi-tamil-sangamam.tips[2]`; `content/details/<locale>.json` → `festivals.kashi-tamil-sangamam-festival` section 4. All of these now say that KTS 5.0 opened at Namo Ghat on 28 Nov 2026.
- `content/details/<locale>.json` → new `places.mahamrityunjay-mandir` (4 sections: timings and aarti, history, Dhanvantari well and jaap, location), and `content/i18n/entries/<locale>.json` → its new `seoTitle`/`seoDescription`. Healing beliefs stay framed as devotees' belief in every locale. The SEO titles name the "Dhanvantari well", not a "healing well".
- Machine-translated and unreviewed; every number checked against the English.
- `content/guides/i18n/<locale>.json` → `currency-exchange-in-varanasi` section 4, paragraph 1 (all 11): the "no transaction or onboarding fee" claim and the issuer names were dropped, because their NPCI source page no longer exists. The paragraph now says the balance is refunded to the card you paid with, and tells readers to check fees in the issuer's app. Machine-edited, unreviewed.

## Added 2026-12-07 (monthly content review — full)
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `projects.highway-package-2026` (summary, timeline): English and Hindi now say NHAI received 32 bids for the four packages of the Ganga and Varuna elevated corridors, under evaluation as of 27 Nov 2026, with no construction start date. The regional text does not have this yet. Not edited by this review.
- `content/i18n/entries/<locale>.json` (all 11) → `projects.airport-expansion` (summary, timeline): English and Hindi gained the progress report of 12 Nov 2026 (terminal about 75%, multi-level parking about 98%, runway work in 2027, under-runway tunnel delayed by a design change). Not edited by this review.
- `content/i18n/entries/<locale>.json` (all 11) → `projects.kashi-tamil-sangamam.timeline`: English and Hindi add "opened by the Vice-President on 28 November 2026". Not edited by this review.
- `content/i18n/entries/<locale>.json` (all 11) → `festivals.ganga-mahotsav` (summary, tips 1 and 4): English and Hindi now describe the 2026 edition (20–23 Nov) in the past tense and say the 2027 dates are not out yet. The regional text still calls 20–23 Nov 2026 upcoming. Not edited by this review.

## Added 2026-12-10 (daily content review — places, quarter 3)
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `places.manikarnika-ghat.seoDescription`: the page had a `seoTitle` but no meta description in any language; English and Hindi gained one this run (the ghat's role and visiting rules, within the 150/155-character budget). The 11 regional entries already have `seoTitle` for this place but still have no `seoDescription`. Not edited by this review (regional entries are outside its scope).

## Added 2026-12-11 (daily content review — places, quarter 4)
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `places.sarnath.seoTitle`: English and Hindi were rewritten this run to lead with "Sarnath"/"सारनाथ स्तूप" and "ticket booking" (the dominant Search Console query, well ahead of the old "timings/museum" phrasing); English also gained a `seoDescription` (none existed before). The 11 regional `seoTitle` entries still read the old "ticket price, timings, museum & how to reach" translation and have no `seoDescription`. Not edited by this review.
- `content/i18n/entries/<locale>.json` (all 11) → `places.sarnath-deer-park.tips` and `.glance` (`timings`, `entry`): English and Hindi dropped two tips and a timings/entry clause that cited an untraceable "2024 guide" with no source in the file (no such source exists in `sources` or `glance.sources`), and instead attribute the base hours/Friday closure to a Central Zoo Authority 2018 factsheet (newly added as a source) and the ticket prices to the existing Khabar Lahariya (Mar 2026) article. The regional entries still have the old tips and timings/entry text built on the unsourced "2024 guide" claim. Not edited by this review.
- `content/i18n/entries/<locale>.json` (all 11) → `places.tulsi-manas.tips`: English and Hindi gained a new tip with the daily aarti time (06:00 and 16:00), confirmed this run from the Incredible India page. Also removed a dead source (captureatrip.com, no longer responding) from `glance.sources` — not a regional-text change. The regional tips lists do not have the new aarti tip yet. Not edited by this review.
- `content/i18n/entries/<locale>.json` (all 11) → `places.st-marys-church.bestTime`: English and Hindi softened "Sunday morning service" to "Sunday service", because re-reading the Diocese of Lucknow CNI page this run found it confirms a weekly Sunday service but not a specific time (the only timed service mentioned on the page is historical, from the colonial era). The regional `bestTime` strings still say "Sunday morning service" in translation. Not edited by this review.

## CTR titles · 2026-12-10
- `messages/<locale>.json` (all 13) → new `meta.placeTitleVisit` (the place title used when a history blog post exists: "timings, how to reach & guide", built from each locale's existing `placeTitle` and `practical.reach` wording) and `meta.festivalTitleAlias` ("{alias} {year} ({name}): {date}, Varanasi", built from each locale's `festivalTitle`).
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `festivals.parshvanath-janma-kalyanak.searchName` ("Posh Dashmi"). It uses the spelling already in that page's `when` line in every locale, so pa is ਪੋਸ਼ ਦਸ਼ਮੀ and sa is पोष दशमी. The translator had suggested ਪੋਹ ਦਸਮੀ and पौष-दशमी. Hindi is पोष दशमी, also as on the page.
- `content/guides/i18n/<locale>.json` (all 11) → `dev-deepawali-2027` title and description: the title now carries the date (13 November). Only bn/or/as/mr/gu/pa/sa got a "Dev Diwali" alias, because those languages also use a separate Diwali word. In ta/te/kn/ml the festival name already is that word. The facts in the descriptions are unchanged.
- Machine-translated, unreviewed.

## Blog post regional translations · 2026-12-11
- `content/guides/i18n/<locale>.json` (all 11 regional locales) → new `kashi-vishwanath-temple-history` (title, description, lead, 5 facts, 8 sections, the 4 visiting tips, 8 FAQs). The weekly blog run of 10 Dec 2026 published this post in English and Hindi only, because it hit its usage limit before the translations were merged; until now the regional pages showed the English text.
- Every number and date was checked against the English string by string. "60 kg" / "37 kg" use each language's own word for kilogram. Opening hours stay "02:30" and "23:00".
- Attributions ("tradition holds", "records show", "one scholar quoted by India Today", "some accounts give") are kept as attributions in every locale. The 1669 and Gyanvapi passages stay neutral.
- Choices worth a native look: mr uses customary Marathi name forms (होळकर, रणजितसिंग, शिंदे) and "शिवाजी महाराज"; pa writes "ਮਹਾਰਾਜਾ ਰਣਜੀਤ ਸਿੰਘ" with respectful plural forms, and "ਬਨਾਰਸ ਦਾ ਸੁਨਹਿਰੀ ਮੰਦਰ" for "Golden Temple of Banaras"; ta writes Sugam Darshan as "சுகம் தரிசனம்"; sa coins "गोलशिखरम्" for dome and uses "मस्जिदः" as a loanword; foreign names (Truschke, Sherring, Maasir-i-Alamgiri) are phonetic transliterations in every script.
- Machine-translated, unreviewed. The Sanskrit in particular has not been read by a fluent reader.

## Ropeway rules and Sangamam closing ceremony · 2026-12-12
- `content/guides/i18n/<locale>.json` (all 11) → `varanasi-ropeway`: new last section (passenger rules: 7 kg luggage, paan-gutkha ban, tickets and NCMC discount, wheelchairs, hours, safety, drones) and a new last FAQ (luggage).
- `content/guides/i18n/<locale>.json` (all 11) → `kashi-tamil-sangamam-2026`: the valedictory sentence in the venue section (section 5, paragraph 2) and the closing-ceremony FAQ answer (FAQ 10) now give Namo Ghat, 3 pm, Rajnath Singh as chief guest and Pralhad Joshi.
- Machine-translated, unreviewed.

## Kashi Tamil Sangamam: what happened · 2026-12-12
- `content/guides/i18n/<locale>.json` (all 11) → `kashi-tamil-sangamam-2026`: new last section ("What happened at Kashi Tamil Sangamam 2026": the closing ceremony at Namo Ghat on 12 Dec, Rajnath Singh's and Pralhad Joshi's remarks, about 1,400 delegates in seven groups, a sixth edition promised without dates); `lead`, `description`, the valedictory sentence in the venue section (section 5, paragraph 2) and the answers of FAQ 1 and FAQ 10 put into the past tense.
- Choices worth a native look: names new to these files are phonetic transliterations (Kamakoti, Chamu Krishna Shastri, Gangaikonda Cholapuram, Kumaraguruparar, News7 Tamil, Dinamalar, Amar Ujala); te, mr and gu write Kumaraguruparar with the Tamil short vowel, the others follow the Hindi long vowel; "research chairs" is a loanword in bn, or, ml and pa and a native term elsewhere; ml and kn headings put the year first, as their Ganga Mahotsav headings do; sa keeps Western digits as in the rest of this guide, and its dual "काशी-तमिलनाड्वोः" needs a fluent reader.
- Machine-translated, unreviewed.

## Thandai wording (AdSense audit) · 2026-12-12
- `content/i18n/entries/<locale>.json` (all 11 regional locales) → `food.thandai.summary`, second sentence only. It used to say bhang is legal from licensed counters, "ask, and start small". It now says some shops also serve a bhang version on Shivratri and Holi, and to ask for plain thandai if you do not want it. English and Hindi changed the same way. The first sentence is unchanged in every locale.
- Machine-translated, unreviewed. Each locale keeps its existing words for bhang, Shivratri, Holi and thandai.

## Place sections, batch 1 · 2026-12-13
- `content/details/<locale>.json` → `places` (all 11 regional locales): new visitor sections, 5 each, for `kashi-vishwanath`, `sarnath`, `sarnath-deer-park`, `kedar-ghat`, `ravidas-ghat`, `hanuman-ghat`, `swarved-mahamandir` and `chet-singh-ghat`. English and Hindi were written from sources on 12 Dec 2026. The regional text is machine-translated from the English, with the Hindi as a second reference, and is unreviewed.
- Checked by script in every locale: the same number of sections as the English, and every number, time, date, price and distance identical to the English, in Western digits.
- Brand and vessel names (Alaknanda Cruiseline and its boats, MV Ganga Vilas, Incredible India, Mahindra Kabira Festival), and ASI, UNESCO, BHU, are in Latin script in these sections. Older text in several locales transliterates them (for example অলকানন্দা, யுனெஸ்கோ), so a page can now show both forms.
- "Nephew" (Mahip Narayan Singh) is rendered as sister's son, following the Hindi भांजे.
- Terms the translators asked a native reader to check: bird names (painted stork, pelican), "votive stupa", "buttress", "buffer zone" and "gazetteer"; the spellings of Kumaraguruparar, Dhundi Raj Ganesh, Umaraha, Baijnath Misr and Gularia; Xuanzang (several locales keep the older Hiuen Tsang form the site already uses).
- Sanskrit uses the site's own page names (केदारघट्टः, हनुमानघट्टः) and keeps some loanwords (गेट्, लॉकर्, क्रूज्, अखाडा).
