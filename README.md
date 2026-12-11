# Selah — Bible study app (working prototype)

A cross-platform Bible study app: reader with translations, word studies, multi-perspective
commentary, a 3D atlas, a dual timeline (events vs. authorship), a people network, and topical research.

**Live:** https://ian-ix.github.io/selah/ (rebuilt automatically on every push to `main`). On iPhone: open it in Safari → Share → *Add to Home Screen*.

## Run it

```powershell
npm install
npm run dev        # http://localhost:5173
npm run build      # production bundle in dist/
```

## What works today

| Area | Status |
|---|---|
| **Reader** | All 66 books, 14 English translations (BSB, KJV, WEB, NET, LEB, ASV, YLT, LSV, Darby, Geneva, Douay–Rheims, BBE, JPS, Tyndale), side-by-side comparison, headings, footnotes, words of Jesus, keyboard nav (←/→, `/` to jump), reference search ("rom 8:28"). |
| **ESV & NIV** | Read through the publishers' own APIs with your free personal key (entered once in the reader, saved only on the device). ESV: [api.esv.org](https://api.esv.org) (non-commercial). NIV: [API.Bible](https://api.bible) Starter plan (non-commercial; add the NIV to your app). Licensed text stays in memory only, copyright notices are shown under each chapter, and NIV views are reported via API.Bible's required FUMS script. |
| **Hover tooltips** | People and places in the text are underlined; hover/tap shows time, place, significance, with jumps to Map / Timeline / Network. Ambiguous names (John, Mary, Joseph, Herod, Saul, James…) are linked only in chapters where the identity is clear. Every place the Bible names (~1,260, from OpenBible.info's geocoding data) is linked in the chapters that name it, which also tells apart places that share a name (the several Ramahs). |
| **Commentary** | 13 voices tagged by perspective — Reformed (Henry, Calvin, Gill), Wesleyan-Arminian (Clarke), Lutheran (Luther, Keil & Delitzsch), Dispensational (Scofield), Patristic (Aquinas' *Catena Aurea*), Restorationist (Johnson), Evangelical (JFB, Barnes, Tyndale Open Study Notes), Jewish background (Lightfoot). Verse-by-verse in the reader (tap a verse number), or read any commentary whole, chapter by chapter, in the Commentaries view. |
| **Word studies** | Every Hebrew, Aramaic and Greek word in the Bible. Turn on **Original words** in the reader and click any word: the panel shows the verse word by word (original, transliteration, BSB English, Strong's) and the word's entry: Strong's definition and KJV renderings, Brown-Driver-Briggs (Hebrew) or Abbott-Smith (Greek), how often and how the BSB renders it, this verse's parsing, and a concordance of every verse with the word lit. BSB text is matched word for word; other translations are matched through the BSB and Strong's KJV renderings. The Words view searches all ~14,000 entries; 34 key words add curated notes and contexts. |
| **3D Atlas** | Real elevation and coastlines in three nested tiers (world → biblical lands → Israel); the finer two are cut into tiles that sharpen as you zoom in (down to ~140 m per pixel over Israel), fading into haze at the edges; panning is kept to the region of interest. ~55 key places with large tap targets (any of the ~1,260 others appears when opened from the reader) and clickable names (names hide only where they would overlap), animated journeys, live compass (tap to turn north up), era filter, fly-to, detail sheet → "Read in context". **Borders:** political maps for 11 periods (2000 BC → AD 60) drawn as crisp vector lines that follow coastlines, on a timeline you can scrub (maps blend as you drag); choosing an era jumps to its map; tap a realm's name for its biblical connection. A checkbox adds the **tribal allotments of Israel** (Joshua 13–19) over any period. |
| **Timeline** | Scroll to move through time, zoom with the + / − buttons (or pinch), drag to pan; three panels: events, *what each book describes*, *when each book was written* — with traditional vs. critical dating toggle and a connector showing the gap between events and authorship. |
| **People** | ~118 people and ~175 sourced relationships (family, conflict, calling/succession, alliances, and *pointing to Christ*: prophets who foretold him and figures who foreshadowed him), laid out through time or in rings around Jesus; hover a person for their relationships in plain sentences; drag, zoom, search, filter; every relation cites its verse. |
| **Topics** | Soteriology, Christology, Eschatology, Baptism, Dispensationalism & Covenant Theology, Sexual Ethics — each with grouped texts, the major traditions in their own terms, open tensions, and a synthesis. Global search across topics, words, people, places, events. |
| **Platform** | Responsive (desktop rail ↔ phone bar of Almanac · Read · Study, where Almanac and Study open radial menus; safe-area aware), light/dark, installable PWA manifest, offline cache of chapters already read (Cache Storage). |

## Architecture

```
src/
  data/        curated, typed datasets (books, people+relations, places+routes, events, lexicon, topics)
  lib/         api.ts (Bible API + cache) · annotate.ts (entity/word linking) · refs.ts · terrain.ts · borders.ts · entities.ts
  components/  Peek (detail sheet), EntityTip, Excerpt, WordStudy, Icons
  views/       Reader, MapView + map/ (three.js), TimelineView (d3-zoom), PeopleView (d3-force), TopicsView, WordsView
scripts/       bake-words.mjs (interlinear + lexicons → public/words) · bake-places.mjs (gazetteer → src/data/gazetteer.json) · bake-terrain.mjs (elevation + colour tiers → public/terrain) · borders-src.mjs + bake-borders.mjs (political maps → public/borders)
  store.ts     zustand: navigation, focus, settings (persisted)
```

Every visual view writes to one `focus` in the store and reads scripture through `<Excerpt>`, so any
item anywhere can show its text and jump to the reader in context.

Scripture and commentary come from the **Free Use Bible API** (https://bible.helloao.org), which
serves public-domain and openly licensed texts with CORS enabled.

## Getting it onto iOS and desktop

1. **Now:** deploy `dist/` to any static host. On iPhone, Safari → Share → *Add to Home Screen*.
2. **App Store (iOS):** wrap with **Capacitor** (`npx cap add ios`). Building and signing needs a Mac with Xcode,
   or a cloud Mac build service (e.g. Codemagic, Ionic Appflow), plus an Apple Developer account.
3. **Desktop app:** wrap with **Tauri** (small, native WebView; needs Rust) or Electron.

## Roadmap to a production app

- **AI topical research:** a small server endpoint that gathers texts (Nave's/Torrey's topical indexes
  plus semantic search) and asks Claude to group and synthesize them for *any* user-entered topic, with
  citations checked against the retrieved verses.
- **ESV on a static host:** the ESV API's error responses have no CORS headers, so `npm run dev` / `npm run preview`
  proxy it at `/esv-api`. When deploying, add the same rewrite (`/esv-api/*` → `https://api.esv.org/*`) on the host, or set
  `VITE_ESV_BASE`. Capacitor/Tauri builds can call it natively.
- **Commercial release:** ESV and NIV keys here are personal and non-commercial. Selling the app needs licences from
  Crossway (ESV) and Biblica (NIV); NASB, CSB and NLT are available through API.Bible's paid plans with the same provider layer (`src/lib/licensed.ts`).
- Notes, highlights, reading plans, sync across devices.

## Map data

Terrain is baked offline by `node --max-old-space-size=7000 scripts/bake-terrain.mjs` (writes `public/terrain`, including tiled levels of detail in `public/terrain/tiles`, and coastline masks in `.cache/bake/masks` that the border bake uses) from Mapzen Terrain Tiles on AWS (SRTM, GMTED2010, ETOPO1) and Natural Earth lakes and rivers; the colouring (desert, steppe, irrigated land) is a model, not imagery. Borders are hand-drawn in `scripts/borders-src.mjs` at atlas scale and baked by `node scripts/bake-borders.mjs` (run it after the terrain bake; it uses [polygon-clipping](https://github.com/mfogel/polygon-clipping) to work out each realm's visible outline and keeps only the edges on land); they are approximate, and many frontiers were fluid or disputed. If the browser has no graphics acceleration, the map notices, draws in reduced detail and says how to turn it on.

## Word data

`node scripts/bake-words.mjs` builds `public/words` (per-chapter interlinear, lexicon and concordance files, and a search index) from files downloaded into `.cache/words`:

| File | Source | Licence |
|---|---|---|
| `bsb_tables.tsv` | [Berean Standard Bible interlinear tables](https://bereanbible.com/bsb_tables.tsv): every word with Strong's number, transliteration, parsing and BSB English | Public domain |
| `HebrewStrong.xml`, `bdb.xml`, `lexindex.xml` | [Open Scriptures Hebrew Lexicon](https://github.com/openscriptures/HebrewLexicon): Strong's Hebrew dictionary and Brown-Driver-Briggs | CC BY 4.0 (texts public domain) |
| `strongs-grk.js` | [Open Scriptures Strong's](https://github.com/openscriptures/strongs) Greek dictionary | CC BY-SA |
| `tbesh.txt`, `tbesg.txt` | [STEPBible.org / Tyndale House brief lexicons](https://github.com/STEPBible/STEPBible-Data): glosses, and Abbott-Smith for Greek | CC BY 4.0 |

The Hebrew definitions in TBESH come from Online Bible's abridged BDB, which needs its own permission, so only its glosses are used. Hebrew is shown without cantillation marks. The derived Greek lexicon files in `public/words/lex/G*.json` carry Strong's text from a CC BY-SA source and are shared under the same licence.

## Place data

`node scripts/bake-places.mjs` (after the word bake, whose BSB text it uses to recognise place names that are also everyday words) builds `src/data/gazetteer.json` from `ancient.jsonl` in [OpenBible.info's Bible Geocoding Data](https://github.com/openbibleinfo/Bible-Geocoding-Data), downloaded into `.cache/geo` (CC BY 4.0). For each place it keeps the spellings the translations use, the likeliest identification and its coordinates (marked as debated when the scholarship disagrees), and the chapters that name it. The ~55 hand-written places in `src/data/places.ts` keep their own summaries and take only the chapters from the dataset. Each place gets a short description from the Easton's Bible Dictionary entry Theographic attaches to it (matched by name and location, via `scripts/easton.mjs`), with the BSB headings of the passages that name it.

## Search text

`node scripts/bake-search.mjs` writes `public/search/bsb.txt`, every BSB verse on one line, from `.cache/bsb-complete.json`. Search loads it (about 1.3 MB compressed) the first time words are searched for, and matches the whole phrase first, then verses containing all the words.

## Notebook

Notes are kept only in the browser that wrote them, in IndexedDB (`selah-notes`), with pasted pictures shrunk to at most 1400 px and stored inside the note. Custom tags are in localStorage (`selah-tags`). There is no sync or export yet: clearing the site's data deletes the notes.

## People groups

`src/data/groups.ts` is a hand-written list of the peoples, nations, tribes and parties the Bible names (Amorites, Philistines, Levites, Pharisees…), with the forms the text uses and a short description. Each is linked in the reader; where the political map draws it, its card shows that realm (a border snapshot and polity key) or tribal allotment.

## People data

`node scripts/bake-people.mjs` (after the word bake) builds `src/data/people-all.json` from [Theographic Bible Metadata](https://github.com/robertrouse/theographic-bible-metadata) (`people.json`, `verses.json`, `peopleGroups.json`, downloaded into `.cache/theo`; CC BY-SA 4.0) and the BSB section headings in `.cache/bsb-complete.json` ([bible.helloao.org](https://bible.helloao.org/api/BSB/complete.json)). It covers everyone the Bible names (~3,000). For each person it finds the spelling the BSB uses in every verse that names them, so the reader links each name to the right one of several namesakes; finds the spelling each other translation uses in the same verse (from their `complete.json` files at bible.helloao.org, downloaded into `.cache/tr`, e.g. `eng_kjv.json`), so "Sheth" in the KJV links to the same Seth and a card lists every spelling; leaves the words that name a people (Amorites, Benjamites) to `src/data/groups.ts`; writes a short description from their Easton's Bible Dictionary entry (public domain), their family, and the passages that name them; and lays everyone out for the People view's Everyone layout. The hand-written people in `src/data/people.ts` keep their own summaries and relationships. The file loads after the app starts. **`src/data/people-all.json` is derived from Theographic and is shared under CC BY-SA 4.0.**

## Accuracy notes

Curated data was written for this prototype and should be reviewed before release. Dates follow a
traditional chronology (early Exodus, Thiele for the kings) with alternatives noted; disputed locations
are flagged "?" on the map. Topic pages aim to present each tradition as its adherents would.
