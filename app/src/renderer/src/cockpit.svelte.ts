// The cockpit (P1): the map fills the window, the widgets float over it (Cockpit.svelte, Widget.svelte). Each section of
// the app (the map, the blocks of Now, Character's parts, the Auction House) is made once by App.svelte and registered
// here by its id (the action `section`); a host for it (the action `host`: a widget's body, the map's place, a cell of
// the Character view) takes the node when it is there, and the node goes back to its home, or to the stash, when no
// host holds it. So the map is never made again, nor the blocks of Now.
// The layouts are the player's (shared/layouts.ts): as many as they like, Ctrl+1 to 9, one shown by itself in instances.
import { t } from '../../shared/i18n'
import { AUCTION } from '../../shared/workspaces'
import { defaultLayouts, dungeonSwitch, layoutsOf, OPACITY, type Layout, type Layouts, type Placed, type WidgetId } from '../../shared/layouts'

/** What fills the window: the map with its widgets, the Character view, or the Auction House (P2 makes the last two sheets). */
export type View = 'map' | 'character' | 'ah'

/** The parts of the Character view, in its grid. */
export const CHARACTER_VIEW = ['character', 'bags', 'bank', 'inventory', 'professions', 'spellbook', 'talents'] as const

export const cockpit = $state({
  view: 'map' as View,
  editing: false,
  layouts: null as Layouts | null,
  /** The layout the player had before the app switched by itself in an instance; null when it did not. */
  before: null as string | null,
  /** In an instance (a dungeon, a raid, a battleground) and in a fight, as the game tells. */
  inside: false,
  combat: false,
})

/** The lines a widget being dragged lines up with (snap.ts), in px of the cockpit; null for none. */
export const guides = $state({ x: null as number | null, y: null as number | null })

/** The Auction House's views stay in its own search: kept for Auction.svelte and item-tip.svelte.ts, which ask whether a
 * view was taken out into a panel of its own. In the cockpit none is. */
export const frame = { missing: [...AUCTION] as string[] }

const TITLES: Record<string, () => string> = {
  next: () => t('map.nextStop.title'),
  attention: () => t('app.now.attention'),
  pins: () => t('app.now.pins'),
  quests: () => t('app.now.quests'),
  nearby: () => t('app.now.nearby'),
  shopping: () => t('items.shopping.title'),
  guide: () => t('app.guide.title'),
  party: () => t('app.layout.party'),
  floors: () => t('app.layout.floors'),
  bosses: () => t('app.layout.bosses'),
  xp: () => t('app.panel.experience'),
  character: () => t('app.top.character'),
  bags: () => t('items.places.bags'),
  bank: () => t('items.places.bank'),
  search: () => t('app.top.auctionSearch'),
  mine: () => t('auction.nav.mine'),
  alerts: () => t('auction.nav.alerts'),
  inventory: () => t('app.top.inventory'),
  professions: () => t('app.top.professions'),
  spellbook: () => t('app.top.spellbook'),
  talents: () => t('app.top.talents'),
}
/** The name of a widget, in the language spoken now. */
export const titleOf = (id: string): string => TITLES[id]?.() ?? id

// The widgets that are sections of Now, whose home is their place in Now's column (out of sight, in the stash).
const HOMED: readonly string[] = ['next', 'attention', 'pins', 'quests', 'nearby', 'shopping', 'guide', ...AUCTION]

const sections = new Map<string, HTMLElement>()
const homes = new Map<string, HTMLElement>()
const hosts = new Map<string, HTMLElement>()
let stash: HTMLElement | undefined

/** Svelte action: this node is the section of that id. */
export function section(node: HTMLElement, id: string): { destroy(): void } {
  sections.set(id, node)
  node.dataset.section = id
  if (HOMED.includes(id) && node.parentElement) homes.set(id, node.parentElement)
  lay(id)
  return { destroy: () => sections.delete(id) }
}

/** Svelte action: this node shows the section of that id while it is there. */
export function host(node: HTMLElement, id: string): { destroy(): void } {
  hosts.set(id, node)
  lay(id)
  return {
    destroy: () => {
      if (hosts.get(id) !== node) return
      hosts.delete(id)
      lay(id)
    },
  }
}

/** Where the sections wait while no host holds them: out of sight, inert. */
export function stashIn(node: HTMLElement): void {
  stash = node
  for (const id of sections.keys()) lay(id)
}

// The section in its host if there is one, else home: a block of Now into its column, anything else into the stash at
// the size it had, so its ResizeObservers see no change.
function lay(id: string): void {
  const node = sections.get(id)
  if (!node) return
  const at = hosts.get(id)
  if (at) {
    if (node.parentElement === at) return
    node.style.width = node.style.height = ''
    at.appendChild(node)
    return
  }
  const home = homes.get(id)
  if (home) {
    if (node.parentElement !== home) home.appendChild(node)
    return
  }
  if (!stash || node.parentElement === stash) return
  const r = node.getBoundingClientRect()
  if (r.width && r.height) {
    node.style.width = `${r.width}px`
    node.style.height = `${r.height}px`
  }
  stash.appendChild(node)
}

/** Shows what holds this section: the map, Character, or the Auction House. False for one it does not know. */
export function reach(id: string): boolean {
  // A part of a page the layout shows as a widget is reached on the map.
  if (id === 'map' || current()?.widgets[id as WidgetId]) cockpit.view = 'map'
  else if ((CHARACTER_VIEW as readonly string[]).includes(id)) cockpit.view = 'character'
  else if (id === 'search' || (AUCTION as readonly string[]).includes(id)) cockpit.view = 'ah'
  else return false
  return true
}

// The layouts.

let saving: ReturnType<typeof setTimeout> | undefined
function save(): void {
  clearTimeout(saving)
  saving = setTimeout(() => {
    if (cockpit.layouts) void window.twinmap.setLayouts($state.snapshot(cockpit.layouts) as Layouts)
  }, 500)
}

/** The layouts the window kept, or the defaults in the language spoken now. */
export function start(kept: unknown): void {
  cockpit.layouts = layoutsOf(kept) ?? defaultLayouts({ questing: t('app.layout.questing'), dungeon: t('app.layout.dungeonName') })
}

/** The layout shown. */
export function current(): Layout | undefined {
  const l = cockpit.layouts
  return l?.layouts.find((x) => x.id === l.current) ?? l?.layouts[0]
}

/** Shows a layout, chosen by the player: one the app switched to by itself is theirs from now on. */
export function show(id: string): void {
  const l = cockpit.layouts
  if (!l || !l.layouts.some((x) => x.id === id)) return
  l.current = id
  cockpit.before = null
  cockpit.view = 'map'
  save()
}

const newId = (): string => `l${Math.random().toString(36).slice(2, 9)}`

/** A new layout, empty or a copy of the one shown, shown at once; its id. */
export function create(copy: boolean): string | undefined {
  const l = cockpit.layouts, from = current()
  if (!l || !from) return
  const id = newId()
  const name = copy ? t('app.layout.copyName', { name: from.name }) : t('app.layout.newName', { n: l.layouts.length + 1 })
  l.layouts.push({ id, name: name.slice(0, 24), timeline: from.timeline, widgets: copy ? structuredClone($state.snapshot(from.widgets)) : {} })
  show(id)
  return id
}

export function rename(id: string, name: string): void {
  const l = cockpit.layouts?.layouts.find((x) => x.id === id), named = name.trim().slice(0, 24)
  if (!l || !named) return
  l.name = named
  save()
}

/** Deletes a layout; never the last one. */
export function remove(id: string): void {
  const l = cockpit.layouts
  if (!l || l.layouts.length < 2) return
  l.layouts = l.layouts.filter((x) => x.id !== id)
  if (l.current === id) l.current = l.layouts[0]!.id
  if (l.dungeonLayout === id) l.dungeonLayout = l.layouts[0]!.id
  if (cockpit.before === id) cockpit.before = null
  save()
}

export function setDungeon(auto: boolean, id: string): void {
  const l = cockpit.layouts
  if (!l) return
  l.dungeonAuto = auto
  if (l.layouts.some((x) => x.id === id)) l.dungeonLayout = id
  save()
}

/** A widget of the layout shown moved, resized, made compact or see-through. */
export function place(id: WidgetId, change: Partial<Placed>): void {
  const w = current()?.widgets[id]
  if (!w) return
  Object.assign(w, change)
  if (w.o === OPACITY.start) delete w.o
  save()
}

export function add(id: WidgetId, x = 0.4, y = 0.3): void {
  const l = current()
  if (!l || l.widgets[id]) return
  l.widgets[id] = { x, y }
  save()
}

export function hide(id: WidgetId): void {
  const l = current()
  if (!l) return
  delete l.widgets[id]
  save()
}

export function clear(): void {
  const l = current()
  if (!l) return
  l.widgets = {}
  save()
}

export function timelineTo(side: 'top' | 'bottom'): void {
  const l = current()
  if (!l) return
  l.timeline = side
  save()
}

export function edit(on: boolean): void {
  cockpit.editing = on
  if (on) cockpit.view = 'map'
}

/** What the game tells changed: the app switches layout on entering an instance, and back on leaving. */
export function game(inside: boolean, combat: boolean): void {
  cockpit.combat = combat
  const l = cockpit.layouts
  if (!l || inside === cockpit.inside) return
  const was = cockpit.inside
  cockpit.inside = inside
  const next = dungeonSwitch(l, { current: l.current, before: cockpit.before }, inside, was)
  l.current = next.current
  cockpit.before = next.before
}
