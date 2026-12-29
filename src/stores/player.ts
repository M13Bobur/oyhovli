import { create } from 'zustand'
import type { Motion } from '../game/movement'
import { createOrbit } from '../game/orbit'
import { SPAWN } from '../world/layout'

/** Har kadrda o'zgaradi, shuning uchun React state'dan tashqarida. Uyga qarab boshlanadi. */
export const motion: Motion = { x: SPAWN.x, y: 0, z: SPAWN.z, vx: 0, vy: 0, vz: 0, heading: Math.PI }
export const orbit = createOrbit(motion)

/** Uyga kirganda boshlang'ich joy. Ikki kishi yonma-yon turadi. */
export function placeAtDoor(side: -1 | 1): void {
  Object.assign(motion, { x: SPAWN.x + side * 0.6, y: 0, z: SPAWN.z, vx: 0, vy: 0, vz: 0, heading: Math.PI })
  Object.assign(orbit, createOrbit(motion))
}

interface PlayerState {
  sitting: boolean
  setSitting(sitting: boolean): void
}

export const usePlayer = create<PlayerState>()((set) => ({
  sitting: false,
  setSitting: (sitting) => set({ sitting }),
}))
