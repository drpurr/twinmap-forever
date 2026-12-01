# Twinmap fork: local-first architecture

Status: proposal, 2026-12-01. No implementation yet.

## 1. Overview / goals

Twinmap is a live map of World of Warcraft: Forever for a second screen. A WoW addon draws a
one-pixel strip on the game window; a desktop app reads that strip, reads the game's own files,
and shows the character on a 2D/3D map with quests, routes, dungeons, items and Auction House data.

This fork has three goals:

1. **No dependency on twinmap.app.** Every request to `api.twinmap.app`, `prices.twinmap.app`
   and `twinmap.app` is removed or replaced with something that runs on the player's PC.
2. **A local app with nothing to maintain.** The player installs one app; its Electron window is the
   main UI, as today. The same map can also be opened in a browser on this PC at
   `http://localhost:8765` (optional) or on a phone (existing LAN mode). No server to deploy, no
   account, no database to run.
3. **Identical functionality.** Every feature in today's README keeps working.

### What actually depends on twinmap.app today

| Dependency | Code | What it does | Fork replacement |
|---|---|---|---|
| `prices.twinmap.app` | `app/src/shared/ah.ts` (`PRICES_URL`), `app/src/main/prices.ts` | Hourly AH listings + 24h history + daily files, written by a GitHub Action (`.github/workflows/prices.yml` → `server/prices/prices.ts`) into a Cloudflare R2 bucket | forever-ah.com public API (no key) |
| `api.twinmap.app/feedback` | `app/src/shared/feedback.ts` | Feedback → GitHub issue in an inbox repo | Opens a prefilled GitHub issue on the fork in the browser |
| `api.twinmap.app/sample` | `app/src/main/samples.ts` | Participation samples (minimap pictures) → R2 | Removed |
| `api.twinmap.app/log` | `app/src/main/gamelog.ts` | Addon log upload | Written to a local file only |
| `api.twinmap.app/errors` | `app/src/main/health.ts` | Health/error reports | Written to a local file only |
| GitHub releases of `catubba/twinmap-forever` | `app/src/main/update.ts`, `app/package.json` `build.publish` | Auto-update | Points at the fork's own releases |
| `twinmap.app` site | `site/`, links in `feedback.ts` | Download page, privacy page | Privacy text ships inside the app; downloads from the fork's GitHub releases |

Everything else (capture, game file reading, maps, 3D, quests, routes, pathfinding) is already local.

## 2. Related existing projects & lessons learned

| Project | Role in Twinmap | Lesson |
|---|---|---|
| Questie / QuestieDB | NPC, item, quest data (`app/src/main/questie.ts`) | Read other addons' data files instead of duplicating databases; keep it optional with a fallback (quest log only) |
| Shortest Path Forever | Journey planning + walking grid (`app/src/main/walk.ts`, `resources/nav`) | Ship the grid with the app so the feature works without the addon |
| Forever Dungeon Routes (Checkov23, MIT) | Dungeon/raid routes (`app/src/shared/dungeon-routes.ts`, generated) | Third-party data is converted at build time and credited in `THIRD-PARTY-LICENSES` |
| CMaNGOS classic-db (GPL) | Boss spawn heights (`app/src/shared/pin-heights.ts`, `more-boss-pins.ts`) | Same: generated tables, licence noted in the file header |
| TomTom, guide addons (RestedXP, Polestar, ...) | Arrow target, guide steps | Integration through the addon's strip, never by patching other addons |
| Leaflet + leaflet-rotate | 2D map | Mature, small; stays |
| Three.js | 3D terrain, buildings, pins | Stays; see section 6 |
| Twinmap's own LAN mode (`app/src/main/lan.ts`) | Serves the same Svelte page to phones on port 8765 | **The key lesson:** the UI is already transport-agnostic (`renderer/src/web.ts`: preload IPC in the window, SSE `/events` + `/call/<name>` in a browser). The "local web" goal is mostly a configuration change, not a rewrite |

## 3. Recommended tech stack

Keep the current stack. It is already local, cross-platform and tested.

| Layer | Today | Keep / change | Why |
|---|---|---|---|
| Host process | Electron 45 + electron-vite | **Keep** | Owns screen capture (koffi FFI to DXGI/BitBlt on Windows, XCB on Linux, a Swift ScreenCaptureKit helper on macOS), game file reading, auto-update. Replacing it costs weeks and gains a smaller download only |
| UI | Svelte 5 + TypeScript, dockview-core panels | Keep | Already runs in a plain browser through `web.ts` |
| 2D map | Leaflet 1.9 + leaflet-rotate | Keep | |
| 3D | Three.js 0.187 | Keep | |
| Native access | koffi (FFI), Swift helper on macOS | Keep | |
| Tests | vitest (most `app/src/main` and `app/src/shared` modules have a `.test.ts`) | Keep | |
| Packaging | electron-builder: NSIS, mac dir/zip, AppImage | Keep, publish to the fork | |
| Cloud | Cloudflare Worker + 2 R2 buckets + hourly GitHub Action | **Remove** | Replaced by local code and the forever-ah.com API |

Pros of the current stack: one language (TS) for host and UI; the UI already consumes price data
through typed files (`shared/ah.ts`), so a new source needs only an adapter.

Cons: Electron download size (~100 MB); the price source (forever-ah.com) is a third-party site with no published operator
or terms.

Rejected:
- **Pure browser, no install**: `getDisplayMedia` needs the player to pick the WoW window every
  session and stops in the background; the File System Access API is Chromium-only and cannot read
  the CASC keys from the game's cache. Feature parity is impossible.
- **Headless Node + tray service**: possible later (section 10), not worth the risk now.

## 4. High-level architecture

```
 WoW client                       Twinmap host (Electron main, one process, local)                UI
 ┌──────────────┐  pixel strip   ┌─────────────────────────────────────────────┐   HTTP/SSE   ┌────────────────────┐
 │ Addon (Lua)  │ ─────────────▶ │ capture-*  → signal/strip decode → link.ts  │ ───────────▶ │ Svelte UI          │
 │ TwinmapForever│               │ client-files, keys (CASC) → tiles/3D data   │  IPC / :8765 │ Electron window    │
 │              │ ◀── files ──── │ questie, walk, trip, guide, prices-fah      │ ◀── /call ── │ browser (optional) │
 └──────────────┘  next to addon │ lan.ts → "web host" (loopback + LAN)        │              └────────────────────┘
                                 └───────────────┬─────────────────────────────┘
                                                 │ HTTPS (only outbound traffic)
                                 ┌───────────────▼──────────────┐
                                 │ forever-ah.com (AH prices)   │
                                 │ GitHub releases (updates)    │
                                 └──────────────────────────────┘
```

Components:
- **Capture & link** (`app/src/main/capture*.ts`, `signal.ts`, `link.ts`): finds the game window,
  reads the strip every 15 ms, decodes it into `GameState`.
- **Game data** (`client-files.ts`, `keys.ts`, `tiles.ts`, `heights.ts`, `buildings.ts`, `interiors.ts`, ...):
  reads the installed client with the keys the server already sent the player; writes derived
  tiles/meshes into the app's data folder.
- **Planning** (`walk.ts`, `trip.ts`, `questie.ts`, `shared/guide.ts`): journeys, quests, guides.
- **Web host** (`lan.ts`, extended): serves `out/renderer` plus `/events` (SSE) and `/call/<name>`.
- **Prices** (`prices.ts` + `prices-fah.ts` adapter, section 5).
- **UI** (`app/src/renderer/src/*`): the Electron window is the main UI; the same page is served to
  browsers on this PC or the home network when the player turns that on.

Data flow back to the game: files written next to the addon (`README`: "files next to the addon from
the app to the game"), read by the addon on `/reload` or login.

## 5. Data pipeline (game → shared formats → viewer)

(The brief's "Lua → intermediate → viewer" item is out of scope; this is the pipeline that exists.)

1. **Live state.** Addon (`addon/TwinmapForever/*.lua`) encodes position, map, quests, target, etc.
   into coloured blocks → `capture-*` reads the row → `shared/strip.ts` `decodeRow` → `link.ts` builds
   `LinkSnapshot` → pushed to the UI 20×/s (`SHOW_EVERY` 50 ms) over IPC and SSE.
2. **Static world data.** Game files (CASC, WDC5 tables via `shared/wdc5.ts`, BLP via `shared/blp.ts`)
   → converted once per game build into PNG tiles, height grids, building meshes, props
   (`tiles-worker.ts`, `parchment-worker.ts`, `minimap-worker.ts`) → cached in the user data folder →
   served at `twinmap://tiles` (window) or `/tiles` (browser).
3. **Addon data.** Questie/QuestieDB, guide addons, Shortest Path → parsed in workers → shared types.
4. **Prices (new).** One adapter producing the existing `shared/ah.ts` types
   (`Listing`, `HoursFile`, `DayFile`), so the UI does not change.
   - *House*: the character's region + ruleset + side → `houseNumber()` (`shared/ah.ts:39`, ids 110–125).
     Realm types (normal/pvp/roleplay/roleplay-pvp × horde/alliance) are rulesets × sides, already in
     the `HOUSES` table.
   - *forever-ah (no setup)*: `GET https://forever-ah.com/v1/houses` once a day → map
     `(region, house_id)` → `house_key`. Hourly after the house's `last_snapshot`: page
     `/v1/houses/{key}/market` (200 rows a page; ~7,000 items ≈ 36 requests, paced 1/s) → `Listing`
     with one level per item (`min_unit`, `quantity`). Chart: `/items/{id}/history?resolution=hour`
     on demand. Shopping list: `/items/{id}/auctions` on demand for exact levels. No key, CORS open.
     Attribution "Forever AH and Blizzard's Battle.net API" shown in the AH tab.
   - Last good data is kept on disk (as `main/prices.ts` does today), so the AH tab works offline
     and while forever-ah is down. `KEEP_DAYS` in `shared/ah.ts` keeps pruning old files.
5. **Telemetry (new, local only).** Logs and health reports go to `<userData>/logs/`; Settings gets
   "Open logs folder". Feedback opens `https://github.com/<fork>/issues/new?body=...` with the
   report prefilled. `samples.ts` and the Participate panel are removed.

## 6. 3D scene & geometry strategy

Unchanged from Twinmap; documented so the fork keeps it intact.
- `renderer/src/terrain3d.ts`: quadtree of tiles, 65×65 height grid per node, map picture draped,
  skirts hide LOD seams; detail down to 4.17 yards near the camera.
- Coordinates: yards from the NW corner of the 64×64 block world grid, x east, z south, y up.
- Layers on top: `ground3d.ts`, `buildings3d.ts`, `props3d.ts`, `inside3d.ts`, `pins3d.ts`,
  `names3d.ts`, `daylight3d.ts`, `arrow3d.ts`.
- Known debt (from the code graph): `terrain3d.ts` is in a 2-file import cycle with each of
  `buildings3d.ts`, `ground3d.ts`, `inside3d.ts` and `props3d.ts`. Fix later by moving shared types to a
  `scene3d-types.ts`; not needed for the fork's goals.

## 7. Route rendering & camera follow system

- Character arrow: `shared/glide.ts` draws the arrow `BEHIND` = 350 ms behind the readings, moving
  at the character's own speed between two readings (addon period 250 ms), so it never predicts.
- Journeys: `walk.ts` (A* on the Shortest Path walking grid, in `walk-worker.ts`) and `trip.ts`;
  drawn as a line with numbered stops in 2D (`Map.svelte`) and 3D (`pins3d.ts`).
- Dungeon routes: `shared/dungeon-routes.ts` (line + ordered stops, each with a `level`).
- Camera follow: the Follow button in 2D/3D keeps the arrow centred (README; exact pan/suspend rules
  to be read from `Map.svelte` / `terrain3d.ts` before any change).
- No changes planned; the web host only changes how snapshots reach the page, not their timing.
  Risk to check: SSE over loopback must keep the 50 ms cadence (it already does over LAN).

## 8. Multi-floor / multi-dungeon handling

- Level inside a dungeon is read from the minimap (`main/minimap.ts`, `minimap-worker.ts`), not
  from height.
- `shared/floors.ts` picks the floor height under the character from building triangles, nearest to
  the last height, with rules measured on recorded runs and CMaNGOS spawns.
- `shared/inside.ts` + `interiors.ts` map rooms per level; `dungeon-doors.ts` links entrances.
- Routes and pins carry a `level`; the 2D view has a level selector, the 3D view cuts buildings at
  the current floor (`buildings3d.ts` `DUNGEON_CUT`).
- No changes planned.

## 9. Proposed folder structure

Same monorepo; changes only:

```
app/
  src/main/
    lan.ts             → web host: loopback without code, LAN with code (existing rules)
    prices.ts          → reads through prices-fah.ts instead of prices.twinmap.app
    prices-fah.ts      NEW: forever-ah.com adapter → shared/ah.ts types
    samples.ts         REMOVED
    gamelog.ts, health.ts  → local files only
    update.ts          → fork's releases
  src/shared/
    feedback.ts        → fork's issue URL, no SEND_TO
    ah.ts              → PRICES_URL replaced by the forever-ah base URL
  src/renderer/src/
    Participate.svelte REMOVED
    Settings.svelte    + Web section
docs/architecture.md   this file
docs/privacy.md        replaces site/privacy.html (shown in-app)
server/                REMOVED (Worker, R2, cron)
site/                  REMOVED or reduced to a static README page on GitHub Pages
.github/workflows/prices.yml  REMOVED
```

### New settings (need sign-off before coding)

| Setting | Type | Default | Range / values |
|---|---|---|---|
| Open the map in a browser on this PC | toggle | On (user decision 2026-12-01, overrides the AGENTS.md "new settings default Off" rule) | On / Off (serves `127.0.0.1:8765`, no code needed) |
| Open in browser | button | — | shown when the toggle is on; opens `http://localhost:8765` |
| Home network access (existing) | toggle | Off | unchanged |
| Open logs folder | button | — | — |

## 10. MVP vs later phases

**M0 Fork hygiene (½ day).** Fork at `drpurr/twinmap-forever` (upstream kept as the `upstream`
remote); appId `io.github.drpurr.twinmap`; `build.publish`, the Mac updater file, the addon's
`X-Website`, the feedback issue link and the README download links point at the fork. The name
stays "Twinmap" for now (rename later: app only, the addon keeps `TwinmapForever`). Privacy links
stay on twinmap.app until M1, because until then the app still sends to upstream's server and
that page describes it. Exit: tests pass and the app builds. "No request to twinmap.app" is the
exit of M4, after M1 and M3 remove the endpoints.

**M1 Telemetry local-only (1 day).** Remove `samples.ts`, Participate panel and `/sample`; logs and
health to files; feedback → prefilled GitHub issue. Exit: tests pass, network log shows no uploads.

**M2 Optional browser view (1 day).** The Electron window stays the main UI, unchanged. `lan.ts`
also serves `127.0.0.1` with no code while the new toggle is on (on by default); LAN keeps its code. Exit: with the
toggle off nothing listens; with it on, every panel works at `http://localhost:8765` next to the
window.

**M3 Prices (2 days). Done with a change:** forever-ah took 9-15 s a page and failed full-house refreshes (2026-12-01), so EU and US use Umbral Market's `/items` (one request a house, item variants included, `app/src/main/prices-umbral.ts`) and KR/TW keep forever-ah (`prices-fah.ts`). The "Data by Umbral Market" credit sits beside the house name. Open: Umbral's ToS section 4 asks for written permission for automated bulk access; ask the operator before a public release. Original plan: `prices-fah.ts` (forever-ah), hourly while open, no new setting (prices
stay on as today). Exit: AH tab, chart, alerts, shopping list and inventory value work from
forever-ah; with the network off the tab shows the last good data.

**M4 Cleanup (½ day).** Delete `server/`, `prices.yml`, the Worker docs; update README.

Later:
- Headless Node service (drop Electron) once capture runs outside Electron on all three OSes.
- Break the `terrain3d.ts` import cycles; split `Map.svelte` and `App.svelte` (lowest cohesion in
  the code graph: 0.016 and 0.021).
- **Own price API + a choice of price APIs** (phase after MVP):
  1. Define a `PriceSource` interface in `app/src/main/prices.ts` that every source implements:
     `houses()`, `listing(house)`, `history(house, items, from, to)`. `prices-fah.ts` becomes the
     first implementation, so later sources plug in without touching the UI.
  2. Add a "Price source" setting: Forever AH (default) / our API / player's own Battle.net key /
     custom URL. Options and defaults need sign-off then, as for the settings in section 9.
  3. Our own API: a small service that pulls Blizzard's Battle.net API hourly, reusing
     `server/prices/prices.ts` (`regions()`, `listingOf()`, `nextHours()`, `nextDay()` — already
     written and tested in `prices.test.ts`). It serves the same file layout Twinmap's app reads, or
     a forever-ah-compatible shape so both adapters are reused. Hosting (static bucket + one cron,
     or a VPS) is decided then; check Blizzard's API terms on serving its data to third parties and
     its 30-day limit first.
  4. Player's own Battle.net key: the same `prices.ts` code run locally, one house, 3 calls/hour.

## 11. Open questions & risks

| # | Item | Impact | Mitigation |
|---|---|---|---|
| 1 | Fork name and branding: "Twinmap" name, logos, appId | Legal / confusion | Pick a new name in M0 (candidate: ForeverMapH*); GPL-3.0 allows the fork, the name is not part of the licence |
| 2 | forever-ah.com is a third-party site: no published operator, terms or uptime promise | Same kind of dependency the fork removes | Cache last good data on disk; adapter isolated in one file, so a local Battle.net source can be added later |
| 3 | forever-ah gives aggregates per item, not every price level; item variants (bonus lists, "of the Eagle") unverified | Shopping list cost and variant prices less exact | Per-item `/auctions` on demand; check variants with a probe in M3 |
| 4 | forever-ah asks ~1 request/s; a full house is ~36 pages | Throttling (429) | Pace 1/s, honour `Retry-After`, fetch only after `last_snapshot` changes |
| 5 | Loopback without a code, on by default: any local program can call `/call/*` | Security | Bind loopback-only for code-less access; keep the existing code for LAN; check `Origin`/`Host` headers against DNS rebinding |
| 6 | Upstream changes keep landing (1.4.0 on 2026-12-01) | Merge cost | Keep fork changes in few files; rebase on upstream releases |
| 7 | macOS auto-update needs signing with the same identity | Updates fail on Mac | Unsigned builds: manual update notice on macOS |
| 8 | Upstream's opt-in "Help improve Twinmap" programme stops for fork users (details below) | Generated tables (room views, boss pins, trainers seen) stop growing from fork users | Keep merging upstream's generated files; contributors can attach local recordings to an issue |

#### Risk 8 in detail: what the participation programme collected

Off by default; one switch in Settings. Sources: `app/src/main/samples.ts`, `server/src/index.ts`,
`site/privacy.html#participation`.

| Data | When | Fields |
|---|---|---|
| Minimap pictures inside dungeons/raids (PNG, ≤200 KB, ~50 KB typical) | Place not found: at most one every 10 s; place found: once per 40-yard square of a level. ≤100 per dungeon run, ≤300 per raid run. Sent on leaving the dungeon | run id (random, new each dungeon), picture number, dungeon map id, minimap zoom, place found (u, v) + match score, and the place from flight-master distances (x, y, z, error) |
| Boss and rare kills, rares targeted | Inside dungeons, sent on leaving | encounter or creature id, place on the minimap |
| Addon log (`/log`) | When the game saves settings (logout, reload) | dungeon entrance places; trainer spells, level, cost, faction standing; creatures, loot objects and quest steps Questie has no place for; unknown NPCs' name, level, kind, windows, wares, quests |
| Health reports (`/errors`) | At most every 30 min | app errors (folders and account/PC/character names removed), minimap read timings |
| All of the above | — | app and addon version, game build and language, a random code per run or session |

Not sent (per the privacy page): names, characters, guild, account, chat, other screen areas, game
files, IP (used only for rate limits, not stored), open-world movement. The mouse over the minimap
blocks pictures for 5 s before and after, so names never appear in them.

Storage: Cloudflare R2 in the EU, deleted after 12 months; daily caps per dungeon (`MAP_DAILY`)
and overall (`DAILY`, `LOG_DAILY`, `ERRORS_DAILY` in `server/wrangler.toml`); a `rules` file can
switch kinds off. The app asks `/want` how many samples a dungeon still needs before sending.

How it was processed: **the processing code is not in this repository.** The server only stores
files ("Nothing here opens a sample; whoever reads them (design/) decodes with care",
`server/src/index.ts:239`), and `design/` is not tracked in git. What the repo shows is the output:
- `app/src/shared/room-views.ts`: "Made by design/minimap/views.py from the minimap samples".
- `app/src/shared/more-boss-pins.ts`: boss positions "the minimap found at their kills
  (design/participation/bosses.ts)".
- `app/src/shared/trainers.ts` reads `trainers-seen.ts`: trainer spells and costs from the programme.
- The privacy page: used to find where the arrow is wrong, correct boss/door/creature places, and
  show what other classes' trainers teach; "the data as it arrives is not published".

Fork impact: these generated files stay in the fork and keep working; only new data stops. Upstream
updates to them can still be merged.
