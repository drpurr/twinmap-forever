// The layouts of the cockpit (P1, docs/architecture.md): the map fills the window and the widgets float over it, each
// layout where they sit, how big, how see-through and which of them are shown. The player makes as many as they like
// and moves between them (Ctrl+1 to 9); in a dungeon, raid or battleground the app may switch to a chosen one by
// itself, and back on leaving. Kept in settings.json, in the app's own window only: a phone has the defaults.

/** The version of what is kept: another one is not read, and the defaults are laid out again. */
export const LAYOUTS_VERSION = 1

/** The widgets there are, by their id. */
export const WIDGETS = ['next', 'attention', 'pins', 'quests', 'nearby', 'guide', 'shopping', 'party', 'floors', 'bosses', 'xp', 'character', 'bags', 'bank', 'inventory', 'professions', 'spellbook', 'talents', 'search', 'mine', 'alerts'] as const
export type WidgetId = (typeof WIDGETS)[number]

/** Where a widget sits: its left and top as fractions of the window (so it keeps its place as the window changes size),
 * its width and the height of its body in px when the player changed them, compact, and its background's opacity in %. */
export interface Placed {
  x: number
  y: number
  w?: number
  h?: number
  compact?: boolean
  o?: number
}

export interface Layout {
  id: string
  name: string
  timeline: 'bottom' | 'top'
  widgets: Partial<Record<WidgetId, Placed>>
}

export interface Layouts {
  version: typeof LAYOUTS_VERSION
  layouts: Layout[]
  current: string
  /** In a dungeon, raid or battleground, switch to dungeonLayout, and back on leaving. */
  dungeonAuto: boolean
  dungeonLayout: string
}

/** A name the player writes, at most this long. */
export const NAME_MOST = 24
/** The background's opacity, in %. */
export const OPACITY = { least: 40, most: 100, start: 88 } as const
/** A widget's width and body height, in px. */
export const SIZE = { least: 180, most: 900, leastHeight: 60, mostHeight: 1200 } as const

/** The layouts at first: one to quest by, one for dungeons. Names are in the language spoken when first made, then the
 * player's. */
export function defaultLayouts(names: { questing: string; dungeon: string }): Layouts {
  return {
    version: LAYOUTS_VERSION,
    layouts: [
      { id: 'questing', name: names.questing, timeline: 'bottom', widgets: { next: { x: 0.015, y: 0.1 }, attention: { x: 0.015, y: 0.32 }, xp: { x: 0.25, y: 0.1 }, quests: { x: 0.745, y: 0.1 }, nearby: { x: 0.745, y: 0.56 } } },
      { id: 'dungeon', name: names.dungeon, timeline: 'bottom', widgets: { party: { x: 0.015, y: 0.1 }, floors: { x: 0.015, y: 0.42 }, bosses: { x: 0.8, y: 0.1 } } },
    ],
    current: 'questing',
    dungeonAuto: true,
    dungeonLayout: 'dungeon',
  }
}

const between = (v: unknown, least: number, most: number): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? Math.min(most, Math.max(least, v)) : undefined)
const nameOf = (name: unknown): string | undefined => (typeof name === 'string' && name.trim() ? name.trim().slice(0, NAME_MOST) : undefined)
const ID = /^[\w-]{1,40}$/

function placedOf(v: unknown): Placed | undefined {
  if (typeof v !== 'object' || !v) return undefined
  const p = v as Record<string, unknown>
  const x = between(p.x, 0, 1), y = between(p.y, 0, 1)
  if (x === undefined || y === undefined) return undefined
  const w = between(p.w, SIZE.least, SIZE.most), h = between(p.h, SIZE.leastHeight, SIZE.mostHeight), o = between(p.o, OPACITY.least, OPACITY.most)
  return { x, y, ...(w !== undefined && { w: Math.round(w) }), ...(h !== undefined && { h: Math.round(h) }), ...(p.compact === true && { compact: true }), ...(o !== undefined && { o: Math.round(o) }) }
}

/** What was kept, if it is ours and of this version, cleaned: unknown widgets and wrong values left out. Undefined
 * otherwise. */
export function layoutsOf(kept: unknown): Layouts | undefined {
  if (typeof kept !== 'object' || !kept) return undefined
  const { version, layouts, current, dungeonAuto, dungeonLayout } = kept as Record<string, unknown>
  if (version !== LAYOUTS_VERSION || !Array.isArray(layouts) || !layouts.length) return undefined
  const out: Layout[] = []
  for (const l of layouts as unknown[]) {
    if (typeof l !== 'object' || !l) return undefined
    const { id, name, timeline, widgets } = l as Record<string, unknown>
    const named = nameOf(name)
    if (typeof id !== 'string' || !ID.test(id) || !named || out.some((o) => o.id === id)) return undefined
    const placed: Layout['widgets'] = {}
    if (typeof widgets === 'object' && widgets)
      for (const w of WIDGETS) {
        const p = placedOf((widgets as Record<string, unknown>)[w])
        if (p) placed[w] = p
      }
    out.push({ id, name: named, timeline: timeline === 'top' ? 'top' : 'bottom', widgets: placed })
  }
  const has = (id: unknown): id is string => out.some((l) => l.id === id)
  return { version, layouts: out, current: has(current) ? current : out[0]!.id, dungeonAuto: dungeonAuto !== false, dungeonLayout: has(dungeonLayout) ? dungeonLayout : out[0]!.id }
}

/** Where the app is, as the layouts care: in an instance (a dungeon, a raid, a battleground) or not. */
export interface Switched {
  /** The layout shown. */
  current: string
  /** The one the player had before the app switched by itself; null when it did not. */
  before: string | null
}

/**
 * The layout to show after the character entered or left an instance. Entering, with the setting on and its layout
 * there, the app switches and remembers the one before; leaving, it goes back to that one if it still exists. A layout
 * the player chose by hand in between is theirs: leaving does not take it away.
 */
export function dungeonSwitch(l: Layouts, now: Switched, inside: boolean, wasInside: boolean): Switched {
  const has = (id: string | null): id is string => id !== null && l.layouts.some((x) => x.id === id)
  if (inside && !wasInside && l.dungeonAuto && has(l.dungeonLayout) && now.current !== l.dungeonLayout) return { current: l.dungeonLayout, before: now.current }
  if (!inside && wasInside && now.before !== null) return { current: now.current === l.dungeonLayout && has(now.before) ? now.before : now.current, before: null }
  return now
}
