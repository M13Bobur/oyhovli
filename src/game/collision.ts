import { MOVE } from '../config/game'
import type { Blocker, Collider, Rect } from '../world/layout'
import { clamp } from './angles'

export interface Vec3 {
  x: number
  y: number
  z: number
}

interface Body {
  x: number
  y?: number
  z: number
  vx: number
  vz: number
}

/** To'siq; balandligi berilmasa hamma joyda to'sadi. */
export type Obstacle = Rect & Partial<Pick<Collider, 'base' | 'over'>>

/** `y` balandlikda turgan odamga shu to'siq tegadimi. */
export const inWay = (c: Obstacle, y: number): boolean =>
  y < (c.over ?? Infinity) && y + MOVE.height > (c.base ?? 0)

/**
 * Tik kapsulani (yuqoridan qaraganda doira) to'siqlardan itarib chiqaradi.
 * Jism sig'maydigan tor oraliqda qolsa `false` qaytaradi.
 * Tezlikning faqat to'siqqa yo'nalgan qismi yo'qoladi, shuning uchun jism devor bo'ylab sirg'anadi.
 */
export function pushOut(body: Body, radius: number, colliders: readonly Obstacle[]): boolean {
  const y = body.y ?? 0
  for (let pass = 0; pass < 4; pass++) {
    let moved = false
    for (const c of colliders) {
      if (!inWay(c, y)) continue
      const left = c.x - c.w / 2
      const right = c.x + c.w / 2
      const back = c.z - c.d / 2
      const front = c.z + c.d / 2
      const dx = body.x - clamp(body.x, left, right)
      const dz = body.z - clamp(body.z, back, front)
      const distance = Math.hypot(dx, dz)
      if (distance >= radius - 1e-9) continue

      let nx = 0
      let nz = 0
      let depth: number
      if (distance > 1e-6) {
        nx = dx / distance
        nz = dz / distance
        depth = radius - distance
      } else {
        // Markaz to'siq ichida: eng yaqin tomondan chiqadi.
        const exits = [body.x - left, right - body.x, body.z - back, front - body.z] as const
        const nearest = Math.min(...exits)
        if (nearest === exits[0]) nx = -1
        else if (nearest === exits[1]) nx = 1
        else if (nearest === exits[2]) nz = -1
        else nz = 1
        depth = nearest + radius
      }
      body.x += nx * depth
      body.z += nz * depth
      const into = body.vx * nx + body.vz * nz
      if (into < 0) {
        body.vx -= into * nx
        body.vz -= into * nz
      }
      moved = true
    }
    if (!moved) return true
  }
  return false
}

/**
 * Sherikka shu qadamda yaqinlashtirmaydi, ustma-ust tushib qolgan bo'lsa yumshoq ajratadi.
 * `from` — jismning qadamdan oldingi joyi, `push` — ajralish uchun ruxsat etilgan siljish.
 */
export function keepApart(
  body: Body,
  from: { x: number; z: number },
  other: { x: number; z: number },
  gap: number,
  push: number,
  heading: number,
): void {
  const allowed = Math.min(gap, Math.hypot(from.x - other.x, from.z - other.z) + push)
  const dx = body.x - other.x
  const dz = body.z - other.z
  const distance = Math.hypot(dx, dz)
  if (distance >= allowed) return
  // Aynan bir nuqtada bo'lsa, orqaga chekinadi.
  const nx = distance > 1e-4 ? dx / distance : -Math.sin(heading)
  const nz = distance > 1e-4 ? dz / distance : -Math.cos(heading)
  body.x = other.x + nx * allowed
  body.z = other.z + nz * allowed
  const into = body.vx * nx + body.vz * nz
  if (into < 0) {
    body.vx -= into * nx
    body.vz -= into * nz
  }
}

/** `origin` dan `dir` (birlik vektor) bo'ylab radiusli shar to'siqqacha qancha bora oladi. */
export function castSphere(
  origin: Vec3,
  dir: Vec3,
  maxDistance: number,
  radius: number,
  blockers: readonly Blocker[],
): number {
  let free = maxDistance
  for (const b of blockers) {
    const x = slab(origin.x, dir.x, b.x - b.w / 2 - radius, b.x + b.w / 2 + radius)
    const y = slab(origin.y, dir.y, b.y0 - radius, b.y1 + radius)
    const z = slab(origin.z, dir.z, b.z - b.d / 2 - radius, b.z + b.d / 2 + radius)
    const enter = Math.max(x[0], y[0], z[0], 0)
    const exit = Math.min(x[1], y[1], z[1])
    if (exit > enter + 1e-9 && enter < free) free = enter
  }
  return free
}

function slab(origin: number, dir: number, min: number, max: number): [number, number] {
  if (Math.abs(dir) < 1e-9) {
    return origin > min && origin < max ? [-Infinity, Infinity] : [Infinity, -Infinity]
  }
  const a = (min - origin) / dir
  const b = (max - origin) / dir
  return a < b ? [a, b] : [b, a]
}
