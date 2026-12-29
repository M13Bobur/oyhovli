import { create } from 'zustand'
import { DEFAULT_CHARACTER, type CharacterId } from '../characters/registry'
import type { AnimationName } from '../characters/types'
import type { Motion } from '../game/movement'
import { createOrbit } from '../game/orbit'
import { SPAWN } from '../world/layout'

/** Har kadrda o'zgaradi, shuning uchun React state'dan tashqarida. Uyga qarab boshlanadi. */
export const motion: Motion = { x: SPAWN.x, y: 0, z: SPAWN.z, vx: 0, vy: 0, vz: 0, heading: Math.PI }
export const orbit = createOrbit(motion)

interface PlayerState {
  characterId: CharacterId
  action: AnimationName
  setCharacter(id: CharacterId): void
  play(action: AnimationName): void
}

export const usePlayer = create<PlayerState>()((set) => ({
  characterId: DEFAULT_CHARACTER,
  action: 'idle',
  setCharacter: (characterId) => set({ characterId }),
  play: (action) => set({ action }),
}))
