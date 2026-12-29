import { HUG, MOVE } from '../config/game'
import type { Rect } from '../world/layout'
import { pushOut } from './collision'

export interface Spot {
  x: number
  z: number
  heading: number
}

interface Point {
  x: number
  z: number
}

const isFree = (p: Point, colliders: readonly Rect[], radius: number): boolean => {
  const body = { x: p.x, z: p.z, vx: 0, vz: 0 }
  return pushOut(body, radius, colliders) && Math.hypot(body.x - p.x, body.z - p.z) < 0.01
}

/** Ikki kishi yuzma-yuz turadigan joy. Orada devor yoki mebel bo'lsa `null`. */
export function hugSpots(a: Point, b: Point, colliders: readonly Rect[]): { a: Spot; b: Spot } | null {
  const distance = Math.hypot(b.x - a.x, b.z - a.z)
  const dx = distance > 0.05 ? (b.x - a.x) / distance : 1
  const dz = distance > 0.05 ? (b.z - a.z) / distance : 0
  for (let d = 0; d <= distance; d += 0.05) {
    if (!isFree({ x: a.x + dx * d, z: a.z + dz * d }, colliders, 0.05)) return null
  }
  // O'rtada joy bo'lmasa, biri joyida qolib, ikkinchisi yaqinlashadi.
  for (const center of [distance / 2, HUG.gap / 2, distance - HUG.gap / 2]) {
    const at = (d: number): Point => ({ x: a.x + dx * d, z: a.z + dz * d })
    const spotA = at(center - HUG.gap / 2)
    const spotB = at(center + HUG.gap / 2)
    if (!isFree(spotA, colliders, MOVE.radius) || !isFree(spotB, colliders, MOVE.radius)) continue
    return {
      a: { ...spotA, heading: Math.atan2(dx, dz) },
      b: { ...spotB, heading: Math.atan2(-dx, -dz) },
    }
  }
  return null
}

/** Sherik yuborgan joyni tekshiradi: faqat yaqin nuqta qabul qilinadi. */
export function parseSpot(value: unknown, from: Point): Spot | null {
  if (typeof value !== 'object' || value === null) return null
  const { x, z, heading } = value as Record<string, unknown>
  if (![x, z, heading].every(Number.isFinite)) return null
  const spot = { x: x as number, z: z as number, heading: heading as number }
  return Math.hypot(spot.x - from.x, spot.z - from.z) <= HUG.keep ? spot : null
}
