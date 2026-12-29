import type { Rect } from '../world/layout'

export interface Point {
  x: number
  z: number
}

export interface NavBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface Navigator {
  isFree(p: Point): boolean
  /** Boshlang'ich nuqtadan keyingi burilish nuqtalari. Bo'sh ro'yxat: yurish shart emas. */
  findPath(from: Point, to: Point): Point[]
}

const NEIGHBOURS = [
  [1, 0], [-1, 0], [0, 1], [0, -1],
  [1, 1], [1, -1], [-1, 1], [-1, -1],
] as const

/** To'siqlardan to'r quradi. `origin` dan yetib bo'lmaydigan kataklar yopiq hisoblanadi. */
export function createNavigator(
  bounds: NavBounds,
  obstacles: readonly Rect[],
  radius: number,
  cell: number,
  origin: Point,
): Navigator {
  const cols = Math.ceil((bounds.maxX - bounds.minX) / cell)
  const rows = Math.ceil((bounds.maxZ - bounds.minZ) / cell)

  const isFree = (p: Point): boolean => {
    if (p.x < bounds.minX || p.x > bounds.maxX || p.z < bounds.minZ || p.z > bounds.maxZ) return false
    return !obstacles.some(
      (o) => Math.abs(p.x - o.x) < o.w / 2 + radius && Math.abs(p.z - o.z) < o.d / 2 + radius,
    )
  }

  /** Kesma birorta kengaytirilgan to'siqni kesib o'tmasligini aniq tekshiradi. */
  const canSee = (a: Point, b: Point): boolean =>
    !obstacles.some((o) => {
      const [x0, x1] = overlap(a.x, b.x, o.x, o.w / 2 + radius)
      const [z0, z1] = overlap(a.z, b.z, o.z, o.d / 2 + radius)
      return Math.min(x1, z1, 1) - Math.max(x0, z0, 0) > 1e-9
    })

  const center = (i: number): Point => ({
    x: bounds.minX + ((i % cols) + 0.5) * cell,
    z: bounds.minZ + (Math.floor(i / cols) + 0.5) * cell,
  })

  const cellAt = (p: Point): number => {
    const c = Math.min(cols - 1, Math.max(0, Math.floor((p.x - bounds.minX) / cell)))
    const r = Math.min(rows - 1, Math.max(0, Math.floor((p.z - bounds.minZ) / cell)))
    return r * cols + c
  }

  const free = Array.from({ length: cols * rows }, (_, i) => isFree(center(i)))

  const nearest = (p: Point, open: ArrayLike<unknown>): number => {
    let best = -1
    let bestDistance = Infinity
    for (let i = 0; i < cols * rows; i++) {
      if (!open[i]) continue
      const c = center(i)
      const distance = Math.hypot(c.x - p.x, c.z - p.z)
      if (distance < bestDistance) {
        bestDistance = distance
        best = i
      }
    }
    return best
  }

  /** Qo'shni katak; diagonalda burchakni kesib o'tmaydi. */
  const step = (i: number, dc: number, dr: number, open: ArrayLike<unknown>): number => {
    const c = i % cols
    const r = Math.floor(i / cols)
    if (c + dc < 0 || c + dc >= cols || r + dr < 0 || r + dr >= rows) return -1
    if (dc !== 0 && dr !== 0 && (!open[r * cols + c + dc] || !open[(r + dr) * cols + c])) return -1
    const next = (r + dr) * cols + c + dc
    return open[next] ? next : -1
  }

  const reachable = new Uint8Array(cols * rows)
  const seed = nearest(origin, free)
  if (seed < 0) throw new Error('Xaritada bo\'sh joy yo\'q')
  reachable[seed] = 1
  const queue = [seed]
  for (let head = 0; head < queue.length; head++) {
    for (const [dc, dr] of NEIGHBOURS) {
      const next = step(queue[head]!, dc, dr, free)
      if (next >= 0 && !reachable[next]) {
        reachable[next] = 1
        queue.push(next)
      }
    }
  }

  const nearestVisible = (p: Point): number => {
    let best = -1
    let bestDistance = Infinity
    for (let i = 0; i < cols * rows; i++) {
      if (!reachable[i]) continue
      const c = center(i)
      const distance = Math.hypot(c.x - p.x, c.z - p.z)
      if (distance < bestDistance && canSee(p, c)) {
        bestDistance = distance
        best = i
      }
    }
    return best >= 0 ? best : nearest(p, reachable)
  }

  const search = (start: number, goal: number): number[] => {
    const cost = new Float64Array(cols * rows).fill(Infinity)
    const parent = new Int32Array(cols * rows).fill(-1)
    const closed = new Uint8Array(cols * rows)
    const open = new MinHeap()
    const goalPoint = center(goal)
    const guess = (i: number) => {
      const c = center(i)
      return Math.hypot(c.x - goalPoint.x, c.z - goalPoint.z)
    }
    cost[start] = 0
    open.push(start, guess(start))
    for (let current = open.pop(); current !== undefined; current = open.pop()) {
      if (current === goal) break
      if (closed[current]) continue
      closed[current] = 1
      for (const [dc, dr] of NEIGHBOURS) {
        const next = step(current, dc, dr, reachable)
        if (next < 0 || closed[next]) continue
        const nextCost = cost[current]! + cell * Math.hypot(dc, dr)
        if (nextCost < cost[next]!) {
          cost[next] = nextCost
          parent[next] = current
          open.push(next, nextCost + guess(next))
        }
      }
    }
    const cells: number[] = []
    for (let i = goal; i !== -1; i = parent[i]!) cells.push(i)
    return cells.reverse()
  }

  const findPath = (from: Point, to: Point): Point[] => {
    const exact = isFree(to) && reachable[cellAt(to)] === 1 && canSee(center(cellAt(to)), to)
    const goalCell = exact ? cellAt(to) : nearest(to, reachable)
    const goal = exact ? { x: to.x, z: to.z } : center(goalCell)
    if (Math.hypot(goal.x - from.x, goal.z - from.z) < 0.05) return []
    if (canSee(from, goal)) return [goal]

    const points = [...search(nearestVisible(from), goalCell).map(center), goal]
    const path: Point[] = []
    let anchor = from
    let i = 0
    while (i < points.length) {
      let far = i
      for (let j = points.length - 1; j > i; j--) {
        if (canSee(anchor, points[j]!)) {
          far = j
          break
        }
      }
      anchor = points[far]!
      path.push(anchor)
      i = far + 1
    }
    return path
  }

  return { isFree, findPath }
}

/** a→b kesmaning [c − half, c + half] oraliqqa tushadigan qismi, 0..1 ulushda. */
function overlap(a: number, b: number, c: number, half: number): [number, number] {
  const d = b - a
  if (Math.abs(d) < 1e-12) return Math.abs(a - c) < half ? [-Infinity, Infinity] : [Infinity, -Infinity]
  const t0 = (c - half - a) / d
  const t1 = (c + half - a) / d
  return t0 < t1 ? [t0, t1] : [t1, t0]
}

class MinHeap {
  private items: { value: number; priority: number }[] = []

  push(value: number, priority: number): void {
    const items = this.items
    items.push({ value, priority })
    let i = items.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (items[p]!.priority <= items[i]!.priority) break
      ;[items[p], items[i]] = [items[i]!, items[p]!]
      i = p
    }
  }

  pop(): number | undefined {
    const items = this.items
    const top = items[0]
    const last = items.pop()
    if (!top || !last) return undefined
    if (items.length > 0) {
      items[0] = last
      let i = 0
      for (;;) {
        const l = i * 2 + 1
        const r = l + 1
        let small = i
        if (l < items.length && items[l]!.priority < items[small]!.priority) small = l
        if (r < items.length && items[r]!.priority < items[small]!.priority) small = r
        if (small === i) break
        ;[items[small], items[i]] = [items[i]!, items[small]!]
        i = small
      }
    }
    return top.value
  }
}
