import type { Seat } from '../world/layout'
import { turnTowards } from './angles'
import type { Motion } from './movement'

const REACH = 1.15
const SHARPNESS = 10

/** `sitter` — o'tirgan sherik: uning o'rni band. */
export function nearestSeat(
  m: Motion,
  seats: readonly Seat[],
  sitter: { x: number; z: number } | null = null,
): Seat | null {
  let best: Seat | null = null
  let bestDistance = REACH
  for (const seat of seats) {
    if (Math.abs(seat.floor - m.y) > 1) continue
    if (sitter && Math.hypot(seat.x - sitter.x, seat.z - sitter.z) < 0.4) continue
    const distance = Math.hypot(seat.x - m.x, seat.z - m.z)
    if (distance < bestDistance) {
      best = seat
      bestDistance = distance
    }
  }
  return best
}

type Spot = { x: number; z: number }

/** Sherik egallagan o'rindiq joyi. Yotgan bo'lsa, boshi turgan o'rindiq. */
export function takenSpot(at: Spot, lying: boolean, seats: readonly Seat[]): Spot {
  if (!lying) return at
  return seats.find(({ lie }) => lie && Math.hypot(lie.x - at.x, lie.z - at.z) < 0.4) ?? at
}

/** Divan bo'sh bo'lsa yotadi, sherik yoniga o'tirsa ikkalasi o'tiradi. */
export function seatPlace(seat: Seat, seats: readonly Seat[], sitter: Spot | null): NonNullable<Seat['lie']> & { lying: boolean } {
  const shared = sitter && seats.some((s) => s !== seat && s.lie && Math.hypot(s.x - sitter.x, s.z - sitter.z) < 0.4)
  return seat.lie && !shared ? { ...seat.lie, lying: true } : { ...seat, lying: false }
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
