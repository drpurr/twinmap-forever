# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Single tests

- App (vitest): `cd app && npx vitest run src/shared/strip.test.ts` (add `-t "<name>"` for one case)
- Addon (node:test + fengari): `cd addon && node --test tests/strip.test.js`
- Addon VM is Lua 5.3 (fengari), the game is 5.1: tests passing does not prove 5.1 compatibility, so still run `luac5.1 -p`.
- Data folder for trials: set `TWINMAP_DATA` to use a scratch folder instead of the real Twinmap data folder.

## Architecture: two one-way channels

Twinmap never reads game memory. The addon and app talk through the screen one way and files the other way.

**Game to app (the strip).**
- `addon/TwinmapForever/Strip.lua` encodes JSON sections into 3-bit colored cells along one window edge.
- `app/src/main/capture*.ts` reads the pixels per platform (Windows, Linux, and the macOS Swift helper in `app/native/`).
- `app/src/shared/strip.ts` decodes the cells into blocks.
- `app/src/shared/game.ts` is the only place that turns readings into `GameState`.
- `addon/tests/record.js` (`npm run record`) writes real addon output to `app/src/shared/strips.fixture.json`, so both sides are tested against the same pixels. `fixture.test.js` fails when the fixture is stale: re-record after any change to what the addon draws.

**App to game (fonts).**
- `app/src/main/signal.ts` rewrites hard-linked font files next to the addon; `Inbox.lua` reads them (letter widths carry bytes).
- Points, routes and guide moves go this way. Addons without `X-Channel: 2` in their .toc fall back to on-demand "slot" addons.

**Screen reads beyond the strip.** Dungeon position comes from reading the game's minimap (`app/src/main/minimap*.ts`), and the character portrait from the character window, because the game API does not expose them.

**App process split.**
- `src/main`: capture, game file reading (maps, tiles, heights, buildings), Questie data, walking paths and nav. Heavy work runs in `*-worker.ts` threads.
- `src/preload/index.ts`: the only bridge; its header lists every call the window may make. A new renderer-to-main call goes there.
- `src/renderer`: Svelte 5 UI (`*.svelte.ts` runes stores), 2D map via Leaflet, 3D via `*3d.ts` modules.
- `src/shared`: code used by both sides (codec, game state, i18n, auction types).
- Maps are built from the player's own game files, never downloaded.

## Docs

- `docs/architecture.md`: plan to remove every `twinmap.app` dependency (prices, feedback, logs, updates). Check it before touching `server/`, `site/` or network code.
- `docs/DUNGEON-NAVIGATION.md`: Sunken Temple navmesh bake/replay (`npm run bake:dungeon-nav`, `replay:dungeon-nav`); opt-in, re-bake after client updates.
- `docs/ADDONS.md`: taint and combat-safety rules for addon code.
