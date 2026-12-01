// Where a widget dragged over the map lands (Widget.svelte): exactly under the pointer, unless one of its edges comes
// within NEAR px of a line worth lining up with: the edges of the free space, its middle, or the edges of another widget
// (side by side GAP apart, or edge to edge). Then it takes that line, and the line is shown.

export const NEAR = 10
export const GAP = 8

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** The space widgets may use, inside the window. */
export interface Room {
  left: number
  top: number
  right: number
  bottom: number
}

/** The place to draw the widget at, and the lines it took (null for none), in px of the window. */
export function snap(at: Box, room: Room, others: Box[]): { x: number; y: number; lineX: number | null; lineY: number | null } {
  const { w, h } = at
  // Each candidate: where the widget's left (or top) would be, and the line to show.
  const xs: [number, number][] = [
    [room.left, room.left],
    [room.right - w, room.right],
    [(room.left + room.right - w) / 2, (room.left + room.right) / 2],
  ]
  const ys: [number, number][] = [
    [room.top, room.top],
    [room.bottom - h, room.bottom],
    [(room.top + room.bottom - h) / 2, (room.top + room.bottom) / 2],
  ]
  for (const o of others) {
    xs.push([o.x, o.x], [o.x + o.w - w, o.x + o.w], [o.x + o.w + GAP, o.x + o.w + GAP], [o.x - GAP - w, o.x - GAP])
    ys.push([o.y, o.y], [o.y + o.h - h, o.y + o.h], [o.y + o.h + GAP, o.y + o.h + GAP], [o.y - GAP - h, o.y - GAP])
  }
  const best = (v: number, list: [number, number][]): [number, number | null] => {
    let pick: [number, number] | null = null
    for (const c of list) if (Math.abs(v - c[0]) < NEAR && (!pick || Math.abs(v - c[0]) < Math.abs(v - pick[0]))) pick = c
    return pick ? [pick[0], pick[1]] : [v, null]
  }
  const [x, lineX] = best(at.x, xs), [y, lineY] = best(at.y, ys)
  // Never out of the room, whatever the pointer did.
  return { x: Math.min(Math.max(room.left, x), Math.max(room.left, room.right - w)), y: Math.min(Math.max(room.top, y), Math.max(room.top, room.bottom - h)), lineX, lineY }
}
