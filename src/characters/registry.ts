import type { CharacterDef } from './types'
import { Bunny } from './models/Bunny'
import { Fox } from './models/Fox'

/** Yangi personaj qo'shish: shu ro'yxatga bitta yozuv. Kalit bazada character_id bo'lib saqlanadi. */
export const CHARACTERS = {
  bunny: { nameKey: 'bunny', Model: Bunny },
  fox: { nameKey: 'fox', Model: Fox },
} as const satisfies Record<string, CharacterDef>

export type CharacterId = keyof typeof CHARACTERS
export const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[]
export const DEFAULT_CHARACTER: CharacterId = 'bunny'

export function getCharacter(id: string): CharacterDef {
  return Object.hasOwn(CHARACTERS, id) ? CHARACTERS[id as CharacterId] : CHARACTERS[DEFAULT_CHARACTER]
}
