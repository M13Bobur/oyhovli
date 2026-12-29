import type { Point } from './navigation'

export interface Mover extends Point {
  /** Y o'qi atrofidagi burchak; 0 — kameraga (+Z) qaragan. */
  heading: number
  path: Point[]
}

/** Harakatlanuvchini yo'l bo'ylab suradi. Hali yurayotgan bo'lsa `true` qaytaradi. */
export function advance(m: Mover, speed: number, turnSharpness: number, dt: number): boolean {
  let left = speed * dt
  while (left > 0) {
    const next = m.path[0]
    if (!next) break
    const dx = next.x - m.x
    const dz = next.z - m.z
    const distance = Math.hypot(dx, dz)
    if (distance > 1e-4) m.heading = turnTowards(m.heading, Math.atan2(dx, dz), turnSharpness * dt)
    if (distance <= left) {
      m.x = next.x
      m.z = next.z
      m.path.shift()
      left -= distance
    } else {
      m.x += (dx / distance) * left
      m.z += (dz / distance) * left
      left = 0
    }
  }
  return m.path.length > 0
}

/** Eng qisqa tomonga silliq burilish. */
export function turnTowards(from: number, to: number, amount: number): number {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + diff * (1 - Math.exp(-amount))
}
