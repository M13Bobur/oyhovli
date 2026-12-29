import type { Seat } from '../world/layout'
import { turnTowards } from './angles'
import type { Motion } from './movement'

const REACH = 1.15
/** Karavotning bir tomonida sherik yotgan bo'lsa, narigi tomoniga shu masofadan ham yotsa bo'ladi. */
const BED_REACH = 2.1
const SHARPNESS = 10

/** `sitter` — o'tirgan sherik: uning o'rni band. */
export function nearestSeat(
  m: Motion,
  seats: readonly Seat[],
  sitter: { x: number; z: number } | null = null,
): Seat | null {
  let best: Seat | null = null
  let bestDistance = Infinity
  const taken = (seat: Seat) => sitter !== null && Math.hypot(seat.x - sitter.x, seat.z - sitter.z) < 0.4
  const shared = seats.some((seat) => seat.lying && taken(seat))
  for (const seat of seats) {
    if (Math.abs(seat.floor - m.y) > 1) continue
    if (taken(seat)) continue
    const distance = Math.hypot(seat.x - m.x, seat.z - m.z)
    if (distance < bestDistance && distance < (seat.lying && shared ? BED_REACH : REACH)) {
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
