import { create } from 'zustand'
import { DEFAULT_CHARACTER, type CharacterId } from '../characters/registry'
import type { Motion } from '../game/movement'
import { createOrbit } from '../game/orbit'
import { SPAWN } from '../world/layout'

/** Har kadrda o'zgaradi, shuning uchun React state'dan tashqarida. Uyga qarab boshlanadi. */
export const motion: Motion = { x: SPAWN.x, y: 0, z: SPAWN.z, vx: 0, vy: 0, vz: 0, heading: Math.PI }
export const orbit = createOrbit(motion)

export type Gesture = 'wave' | 'hug'

interface PlayerState {
  characterId: CharacterId
  /** Harakatsiz turgandagi imo-ishora. */
  gesture: Gesture | null
  sitting: boolean
  setCharacter(id: CharacterId): void
  play(gesture: Gesture | null): void
  setSitting(sitting: boolean): void
}

export const usePlayer = create<PlayerState>()((set) => ({
  characterId: DEFAULT_CHARACTER,
  gesture: null,
  sitting: false,
  setCharacter: (characterId) => set({ characterId }),
  play: (gesture) => set({ gesture }),
  setSitting: (sitting) => set({ sitting }),
}))
