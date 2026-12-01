import { expect, test } from 'vitest'
import { snap } from './snap'

const room = { left: 16, top: 56, right: 1424, bottom: 810 }

test('a widget lands under the pointer when nothing is near', () => {
  expect(snap({ x: 400, y: 300, w: 260, h: 120 }, room, [])).toEqual({ x: 400, y: 300, lineX: null, lineY: null })
})

test('near an edge of the room, or its middle, it takes that line', () => {
  expect(snap({ x: 22, y: 61, w: 260, h: 120 }, room, [])).toMatchObject({ x: 16, y: 56, lineX: 16, lineY: 56 })
  expect(snap({ x: 1160, y: 300, w: 260, h: 120 }, room, [])).toMatchObject({ x: 1164, lineX: 1424 })
  expect(snap({ x: 594, y: 300, w: 260, h: 120 }, room, [])).toMatchObject({ x: 590, lineX: 720 })
})

test('beside another widget it lines up with its edges, or sits a gap apart', () => {
  const other = { x: 16, y: 100, w: 260, h: 200 }
  expect(snap({ x: 290, y: 104, w: 260, h: 120 }, room, [other])).toMatchObject({ x: 284, y: 100, lineX: 284, lineY: 100 })
  expect(snap({ x: 20, y: 312, w: 260, h: 120 }, room, [other])).toMatchObject({ x: 16, y: 308 })
})

test('it never leaves the room', () => {
  expect(snap({ x: -200, y: 2000, w: 260, h: 120 }, room, [])).toMatchObject({ x: 16, y: 690 })
})
