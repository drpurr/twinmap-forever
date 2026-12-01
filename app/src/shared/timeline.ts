// The timeline of the cockpit (P1, Timeline.svelte): what comes next, as stations along a line. Inside a dungeon its
// bosses in the order of its route, the killed ones behind; else the steps of the guide an addon follows; else the
// stops of the player's route. The map shows where things are; the line shows in what order.
import { DUNGEON_ROUTES } from './dungeon-routes'
import type { Guide, GuidePlace } from './guide'
import { killedIn, nameOfBoss } from './inside'
import type { Route, Stop } from './route'

export type StationState = 'done' | 'current' | 'ahead'

/** Where a click on a station takes the map. */
export type Go = { kind: 'floor'; level: number } | { kind: 'place'; at: GuidePlace } | { kind: 'stop'; stop: Stop }

export interface Station {
  name: string
  /** A few words under the name: a count, killed, next. Empty for none. */
  note: string
  state: StationState
  go?: Go
}

export interface Line {
  kind: 'dungeon' | 'guide' | 'route'
  stations: Station[]
}

/** The steps of a guide shown at most: a few behind the current one, the rest ahead. */
export const STEPS_SHOWN = { behind: 2, ahead: 6 } as const

/** The bosses of the dungeon the character is in, in the order of its route. Empty where the app has no route of it. */
export function dungeonStations(inst: number, kills: unknown, words: { killed: string; next: string }): Station[] {
  const killed = killedIn(kills, inst)
  const bosses = DUNGEON_ROUTES.filter((r) => r.map === inst).flatMap((r) => r.stops.filter((s) => s[0] === 'boss'))
  const seen = new Set<string>()
  const out: Station[] = []
  let current = false
  for (const [, name, , , level] of bosses) {
    if (seen.has(name)) continue
    seen.add(name)
    const done = killed.has(nameOfBoss(name))
    const state: StationState = done ? 'done' : current ? 'ahead' : 'current'
    if (state === 'current') current = true
    out.push({ name, note: done ? words.killed : state === 'current' ? words.next : '', state, go: { kind: 'floor', level } })
  }
  return out
}

/** The steps of a guide around the current one. */
export function guideStations(guide: Guide | null | undefined): Station[] {
  if (guide?.kind !== 'guide' || !guide.steps.length) return []
  const now = Math.max(0, guide.steps.findIndex((s) => s.state === 'current'))
  return guide.steps.slice(Math.max(0, now - STEPS_SHOWN.behind), now + STEPS_SHOWN.ahead + 1).map((s) => {
    const counted = s.lines.find((l) => l.count && !l.done)?.count
    return {
      name: s.title.replace(/::\d+/g, ''), // a guide's own number of an NPC, after its name
      note: counted ? `${counted[0]}/${counted[1]}` : '',
      state: s.state === 'current' ? 'current' : s.state === 'done' || s.state === 'skipped' ? 'done' : 'ahead',
      ...(s.at && { go: { kind: 'place' as const, at: s.at } }),
    }
  })
}

/** The stops of the player's route, those before the next one done. */
export function routeStations(route: Route): Station[] {
  return route.stops.map((stop, i) => ({ name: stop.name, note: '', state: i < route.next ? 'done' : i === route.next ? 'current' : 'ahead', go: { kind: 'stop', stop } }))
}

/** The line the cockpit shows: the dungeon's, the guide's, or the route's, whichever has stations first; null for none. */
export function lineOf(inst: number | undefined, kills: unknown, guide: Guide | null | undefined, route: Route, words: { killed: string; next: string }): Line | null {
  const inDungeon = inst !== undefined ? dungeonStations(inst, kills, words) : []
  if (inDungeon.length) return { kind: 'dungeon', stations: inDungeon }
  const steps = guideStations(guide)
  if (steps.length) return { kind: 'guide', stations: steps }
  const stops = routeStations(route)
  return stops.length ? { kind: 'route', stations: stops } : null
}
