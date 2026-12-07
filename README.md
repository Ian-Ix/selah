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
| **Hover tooltips** | People and places in the text are underlined; hover/tap shows time, place, significance, with jumps to Map / Timeline / Network. Ambiguous names (John, Mary, Joseph, Herod, Saul, James…) are linked only in chapters where the identity is clear. |
| **Commentary** | 13 voices tagged by perspective — Reformed (Henry, Calvin, Gill), Wesleyan-Arminian (Clarke), Lutheran (Luther, Keil & Delitzsch), Dispensational (Scofield), Patristic (Aquinas' *Catena Aurea*), Restorationist (Johnson), Evangelical (JFB, Barnes, Tyndale Open Study Notes), Jewish background (Lightfoot). Verse-by-verse; tap a verse number. |
| **Word studies** | 34 key Hebrew/Greek words with lemma, transliteration, Strong's, semantic range, and the same word used in other contexts (live excerpts). Dotted-underlined words in the reader open them. |
| **3D Atlas** | Real elevation and coastlines in three levels of detail (world → biblical lands → Israel at ~300 m), fading into haze at the edges; panning is kept to the region of interest. ~55 places with large tap targets and clickable names (names hide only where they would overlap), animated journeys, live compass (tap to turn north up), era filter, fly-to, detail sheet → "Read in context". **Borders:** political maps for 11 periods (2000 BC → AD 60) on a timeline you can scrub (maps blend as you drag); choosing an era jumps to its map; tap a realm's name for its biblical connection. |
| **Timeline** | Zoom/pan; three lanes: events, *what each book describes*, *when each book was written* — with traditional vs. critical dating toggle and a connector showing the gap between events and authorship. |
| **People** | ~115 people and ~150 sourced relationships (family, conflict, calling/succession, alliances), laid out chronologically; drag, zoom, search, filter; every relation cites its verse. |
| **Topics** | Soteriology, Christology, Eschatology, Baptism, Dispensationalism & Covenant Theology, Sexual Ethics — each with grouped texts, the major traditions in their own terms, open tensions, and a synthesis. Global search across topics, words, people, places, events. |
| **Platform** | Responsive (desktop rail ↔ phone tab bar, safe-area aware), light/dark, installable PWA manifest, offline cache of chapters already read (Cache Storage). |

## Architecture

```
src/
  data/        curated, typed datasets (books, people+relations, places+routes, events, lexicon, topics)
  lib/         api.ts (Bible API + cache) · annotate.ts (entity/word linking) · refs.ts · terrain.ts · borders.ts · entities.ts
  components/  Peek (detail sheet), EntityTip, Excerpt, WordStudy, Icons
  views/       Reader, MapView + map/ (three.js), TimelineView (d3-zoom), PeopleView (d3-force), TopicsView, WordsView
scripts/       bake-terrain.mjs (elevation + colour tiers → public/terrain) · borders-src.mjs + bake-borders.mjs (political maps → public/borders)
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

- **Full original-language layer:** replace the trigger-word heuristic with word-level alignment from
  STEPBible TAHOT/TAGNT (CC BY 4.0) so every word links to its lemma, morphology and full concordance.
- **Complete entity data:** import Theographic Bible Metadata (people, places, events, ~3,000 people,
  CC BY-SA) and OpenBible.info geocoding to cover every named person and place.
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

Terrain is baked offline by `node --max-old-space-size=6000 scripts/bake-terrain.mjs` from Mapzen Terrain Tiles on AWS (SRTM, GMTED2010, ETOPO1) and Natural Earth lakes and rivers; the colouring (desert, steppe, irrigated land) is a model, not imagery. Borders are hand-drawn in `scripts/borders-src.mjs` at atlas scale and baked by `node scripts/bake-borders.mjs`; they are approximate, and many frontiers were fluid or disputed.

## Accuracy notes

Curated data was written for this prototype and should be reviewed before release. Dates follow a
traditional chronology (early Exodus, Thiele for the kings) with alternatives noted; disputed locations
are flagged "?" on the map. Topic pages aim to present each tradition as its adherents would.
