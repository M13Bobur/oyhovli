import type { ComponentType, RefObject } from 'react'
import type { uz } from '../texts/uz'

export const ANIMATION_NAMES = ['idle', 'walk', 'run', 'jump', 'sit', 'lie', 'hug', 'wave'] as const
export type AnimationName = (typeof ANIMATION_NAMES)[number]

/** Model shu holatdan idle/walk/run ni tezlikka qarab o'zi aralashtiradi. */
export interface AnimationState {
  name: AnimationName
  /** Gorizontal tezlik, m/s. */
  speed: number
  /** Vertikal tezlik, sakrash uchun. */
  vy: number
}

export interface CharacterModelProps {
  /** Har kadrda o'qiladi, shuning uchun almashish React'ni qayta chizmaydi. */
  animation: RefObject<AnimationState>
}

export interface CharacterDef {
  nameKey: keyof typeof uz.characters
  /** Hozir low-poly komponent; keyin shu yerga GLB yuklovchi komponent qo'yiladi. */
  Model: ComponentType<CharacterModelProps>
}
