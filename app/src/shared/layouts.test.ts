import { describe, expect, it } from 'vitest'
import { defaultLayouts, dungeonSwitch, layoutsOf, type Layouts } from './layouts'
import { mapFiltersOf } from './layers'

const first = (): Layouts => defaultLayouts({ questing: 'Questing', dungeon: 'Dungeon' })

describe('layoutsOf', () => {
  it('takes what this version kept, as it was', () => {
    expect(layoutsOf(first())).toEqual(first())
  })
  it('leaves out what is not layouts of this version', () => {
    const one = { id: 'a', name: 'A', timeline: 'bottom', widgets: {} }
    for (const kept of [null, 'x', { version: 2, layouts: [one] }, { version: 1, layouts: [] }, { version: 1, layouts: [{ ...one, id: 'a b' }] }, { version: 1, layouts: [one, one] }, { version: 1, layouts: [{ ...one, name: ' ' }] }])
      expect(layoutsOf(kept)).toBeUndefined()
  })
  it('cleans a layout: unknown widgets out, sizes and opacity inside their ranges, names trimmed and cut', () => {
    const kept = {
      version: 1,
      layouts: [{ id: 'a', name: ` ${'x'.repeat(30)} `, timeline: 'sideways', widgets: { quests: { x: 1.4, y: -1, w: 5000, h: 10, o: 5, compact: 'yes' }, map: { x: 0, y: 0 }, party: { x: 'left' } } }],
      current: 'gone',
      dungeonAuto: 'no',
      dungeonLayout: 'gone',
    }
    expect(layoutsOf(kept)).toEqual({ version: 1, layouts: [{ id: 'a', name: 'x'.repeat(24), timeline: 'bottom', widgets: { quests: { x: 1, y: 0, w: 900, h: 60, o: 40 } } }], current: 'a', dungeonAuto: true, dungeonLayout: 'a' })
  })
})

describe('dungeonSwitch', () => {
  const l = first()
  it('switches on entering, and goes back on leaving', () => {
    const inside = dungeonSwitch(l, { current: 'questing', before: null }, true, false)
    expect(inside).toEqual({ current: 'dungeon', before: 'questing' })
    expect(dungeonSwitch(l, inside, false, true)).toEqual({ current: 'questing', before: null })
  })
  it('does nothing with the setting off, or while staying inside or outside', () => {
    expect(dungeonSwitch({ ...l, dungeonAuto: false }, { current: 'questing', before: null }, true, false)).toEqual({ current: 'questing', before: null })
    const now = { current: 'dungeon', before: 'questing' }
    expect(dungeonSwitch(l, now, true, true)).toBe(now)
  })
  it('keeps a layout chosen by hand inside the dungeon when leaving', () => {
    const l3 = { ...l, layouts: [...l.layouts, { id: 'raid', name: 'Raid', timeline: 'bottom' as const, widgets: {} }] }
    expect(dungeonSwitch(l3, { current: 'raid', before: 'questing' }, false, true)).toEqual({ current: 'raid', before: null })
  })
  it('does not go back to a layout deleted meanwhile', () => {
    const l1 = { ...l, layouts: l.layouts.filter((x) => x.id !== 'questing') }
    expect(dungeonSwitch(l1, { current: 'dungeon', before: 'questing' }, false, true)).toEqual({ current: 'dungeon', before: null })
  })
})

describe('mapFiltersOf', () => {
  it('keeps the layers chosen, and kinds as names; nothing of ours is undefined', () => {
    const f = mapFiltersOf({ layers: { routes: true }, kindsOff: ['ore:copper', 7, ''], hideGrey: ['herbs'] })
    expect(f?.layers.routes).toBe(true)
    expect(f?.kindsOff).toEqual(['ore:copper'])
    expect(f?.hideGrey).toEqual(['herbs'])
    expect(mapFiltersOf({ kindsOff: [] })).toBeUndefined()
    expect(mapFiltersOf(null)).toBeUndefined()
  })
})
