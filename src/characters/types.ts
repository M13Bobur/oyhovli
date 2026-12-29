import type { ComponentType, RefObject } from 'react'
import type { uz } from '../texts/uz'

export const ANIMATION_NAMES = ['idle', 'walk', 'sit', 'hug', 'wave'] as const
export type AnimationName = (typeof ANIMATION_NAMES)[number]

export interface CharacterModelProps {
  /** Har kadrda o'qiladi, shuning uchun almashish React'ni qayta chizmaydi. */
  animation: RefObject<AnimationName>
}

export interface CharacterDef {
  nameKey: keyof typeof uz.characters
  /** Hozir low-poly komponent; keyin shu yerga GLB yuklovchi komponent qo'yiladi. */
  Model: ComponentType<CharacterModelProps>
}
