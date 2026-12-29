import { create } from 'zustand'
import { DEFAULT_CHARACTER, type CharacterId } from '../characters/registry'
import type { AnimationName } from '../characters/types'
import { GAME } from '../config/game'
import type { Mover } from '../game/movement'
import { createNavigator, type Point } from '../game/navigation'
import { BOUNDS, OBSTACLES, SPAWN } from '../world/layout'

const navigator = createNavigator(BOUNDS, OBSTACLES, GAME.playerRadius, GAME.navCell, SPAWN)

/** Har kadrda o'zgaradi, shuning uchun React state'dan tashqarida. */
export const mover: Mover = { ...SPAWN, heading: 0, path: [] }

interface PlayerState {
  characterId: CharacterId
  /** Yurilayotgan joy, belgi ko'rsatish uchun. */
  target: Point | null
  hasWalked: boolean
  action: AnimationName
  setCharacter(id: CharacterId): void
  walkTo(point: Point): void
  arrive(): void
  play(action: AnimationName): void
}

export const usePlayer = create<PlayerState>()((set) => ({
  characterId: DEFAULT_CHARACTER,
  target: null,
  hasWalked: false,
  action: 'idle',
  setCharacter: (characterId) => set({ characterId }),
  walkTo: (point) => {
    mover.path = navigator.findPath(mover, point)
    set({ target: mover.path.at(-1) ?? null, hasWalked: true, action: 'idle' })
  },
  arrive: () => set({ target: null }),
  play: (action) => {
    mover.path = []
    set({ action, target: null })
  },
}))
