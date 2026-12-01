import { expect, test } from 'vitest'
import { dungeonStations, guideStations, lineOf, routeStations } from './timeline'
import { noRoute } from './route'

const words = { killed: 'killed', next: 'next' }

test('in a dungeon: its bosses in the order of the route, the killed ones done, the first alive next', () => {
  const s = dungeonStations(389, { map: 389, list: ['Oggleflint'] }, words)
  expect(s.map((x) => [x.name, x.state, x.note])).toEqual([
    ['Oggleflint', 'done', 'killed'],
    ['Taragaman the Hungerer', 'current', 'next'],
    ['Bazzalan', 'ahead', ''],
    ['Jergosh the Invoker', 'ahead', ''],
  ])
  expect(s[1]!.go).toEqual({ kind: 'floor', level: 0 })
  expect(dungeonStations(389, { map: 1, list: ['Oggleflint'] }, words)[0]!.state, 'kills of another dungeon do not count').toBe('current')
  expect(dungeonStations(999999, undefined, words)).toEqual([])
})

test('a guide: the steps around the current one, with the count of what is left to do', () => {
  const step = (n: number, state: 'done' | 'current' | 'next') => ({ n, title: `Step ${n}`, state, lines: n === 5 ? [{ kind: 'kill' as const, text: 'Trolls', done: false, count: [6, 10] as [number, number] }] : [], at: { m: 1435, x: 50, y: 50 } })
  const guide = { kind: 'guide' as const, source: 'RestedXP', id: 'g', title: 'G', commands: [], steps: Array.from({ length: 20 }, (_, i) => step(i + 1, i < 4 ? 'done' : i === 4 ? 'current' : 'next')), done: 4, guides: [] }
  const s = guideStations(guide)
  expect(s.map((x) => x.name)).toEqual(['Step 3', 'Step 4', 'Step 5', 'Step 6', 'Step 7', 'Step 8', 'Step 9', 'Step 10', 'Step 11'])
  expect(s[2]).toMatchObject({ state: 'current', note: '6/10', go: { kind: 'place', at: { m: 1435, x: 50, y: 50 } } })
  expect(guideStations({ kind: 'none' })).toEqual([])
})

test('the line: the dungeon first, then the guide, then the route; none when all are empty', () => {
  const route = { ...noRoute(), stops: [{ name: 'Bank', continent: 1, at: { x: 0, y: 0 }, pin: null }, { name: 'AH', continent: 1, at: { x: 1, y: 1 }, pin: null }], next: 1 } as Parameters<typeof routeStations>[0]
  expect(routeStations(route).map((x) => x.state)).toEqual(['done', 'current'])
  expect(lineOf(389, undefined, null, route, words)?.kind).toBe('dungeon')
  expect(lineOf(undefined, undefined, null, route, words)?.kind).toBe('route')
  expect(lineOf(undefined, undefined, null, noRoute(), words)).toBeNull()
})
