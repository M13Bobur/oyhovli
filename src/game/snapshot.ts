import type { AnimationName } from '../characters/types'
import { SYNC } from '../config/game'

/** Sherikka yuboriladigan holat. Tarmoq qatlami (3-bosqich) faqat shuni o'qiydi. */
export interface PlayerSnapshot {
  x: number
  y: number
  z: number
  heading: number
  speed: number
  animation: AnimationName
}

const round = (value: number): number => Math.round(value * 100) / 100

const same = (a: PlayerSnapshot, b: PlayerSnapshot): boolean =>
  a.x === b.x && a.y === b.y && a.z === b.z && a.heading === b.heading &&
  a.speed === b.speed && a.animation === b.animation

/** Holatni sekundiga ko'pi bilan `rate` marta va faqat o'zgarganda tarqatadi. To'xtagandagi oxirgi holat ham boradi. */
export function createSnapshotFeed(rate: number = SYNC.rate) {
  const listeners = new Set<(snapshot: PlayerSnapshot) => void>()
  let elapsed = Infinity
  let last: PlayerSnapshot | null = null
  return {
    get latest() {
      return last
    },
    subscribe(listener: (snapshot: PlayerSnapshot) => void): () => void {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    update(dt: number, state: PlayerSnapshot): void {
      elapsed += dt
      if (elapsed < 1 / rate - 1e-6) return
      const next: PlayerSnapshot = {
        x: round(state.x),
        y: round(state.y),
        z: round(state.z),
        heading: round(Math.atan2(Math.sin(state.heading), Math.cos(state.heading))),
        speed: round(state.speed),
        animation: state.animation,
      }
      if (last && same(last, next)) return
      last = next
      elapsed = 0
      listeners.forEach((listener) => listener(next))
    },
  }
}

export const playerSnapshots = createSnapshotFeed()
