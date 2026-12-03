
# Repository Addon Guidelines

## Performance

- Costs nothing while off: no events, hooks, OnUpdate or tickers until the
  feature is enabled. Creating an inert event frame at load is fine. Build
  everything else lazily on first enable.
- Cheap while on: event-driven, no OnUpdate polling, no wall-clock timers used
  as logic gates, no per-frame table allocations in hot paths.
- New settings default OFF. Behavior changes without opt-in only for bug fixes.
- Make skinning/setup calls idempotent: a second call on the same frame bails
  after one table lookup, so they're safe inside refresh hooks.
- Run third-party callbacks protected (pcall/xpcall), so one failing callback
  can't break the host.

## Layout

- `addon/TwinmapForever/`: WoW addon. Draws a 1-pixel color strip
  (`Strip.lua`) that the app reads off the screen.
- `app/`: Electron + Svelte desktop app. `src/main` (capture, game files,
  nav), `src/renderer` (2D/3D map), `src/shared` (strip codec, i18n).
- `server/`: Cloudflare worker + AH price job (being removed, see
  `docs/architecture.md`). `site/`: download page.

## Commands

- App: `cd app && npm run check && npm test && npm run build`
- Addon (Lua in fengari against a fake client): `cd addon && npm test`
- Server: `node --test server/src/index.test.ts server/prices/prices.test.ts`
- Lua syntax and limits: `luac5.1 -p addon/TwinmapForever/*.lua`

## Gotchas

- Strip protocol: `ns.PROTOCOL` in `TwinmapForever.lua` and the decoder in
  `app/src/shared/strip.ts` change together. Bump it only for breaking changes.
- New UI strings go in every `app/src/shared/i18n/<locale>/` file.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:

- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
