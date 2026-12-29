import type { Seat } from '../world/layout'
import { turnTowards } from './angles'
import type { Motion } from './movement'

const REACH = 1.15
const SHARPNESS = 10

export function nearestSeat(m: Motion, seats: readonly Seat[]): Seat | null {
  let best: Seat | null = null
  let bestDistance = REACH
  for (const seat of seats) {
    const distance = Math.hypot(seat.x - m.x, seat.z - m.z)
    if (distance < bestDistance) {
      best = seat
      bestDistance = distance
    }
  }
  return best
}

/** O'rindiqqa o'tirish yoki undan turish paytida silliq siljitadi. Yetib borsa `true`. */
export function glideTo(m: Motion, x: number, y: number, z: number, heading: number, dt: number): boolean {
  const keep = Math.exp(-SHARPNESS * dt)
  m.x = x + (m.x - x) * keep
  m.y = y + (m.y - y) * keep
  m.z = z + (m.z - z) * keep
  m.vx = m.vy = m.vz = 0
  m.heading = turnTowards(m.heading, heading, SHARPNESS * dt)
  if (Math.hypot(m.x - x, m.y - y, m.z - z) > 0.03) return false
  m.x = x
  m.y = y
  m.z = z
  return true
}
