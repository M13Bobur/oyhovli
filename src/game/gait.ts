import { CHARACTER_SCALE } from '../config/game'

/** Son bo'g'inidan tovongacha, model birligida. */
export const LEG = 0.23

/** Bir to'liq qadam sikli (chap va o'ng) masofasi, metr. Tez yurganda qadam uzayadi. */
export const strideLength = (speed: number): number => 0.37 + 0.32 * speed

/**
 * Oyoq tebranish burchagi. Tayanch oyoq yerga tekkan paytda tovon tezligi
 * yurish tezligiga teng chiqadigan qilib tanlanadi, shuning uchun oyoq sirpanmaydi.
 */
export const swingAngle = (speed: number): number =>
  strideLength(speed) / (2 * Math.PI * LEG * CHARACTER_SCALE)

/** Sikl fazasining o'sishi, radian. */
export const phaseStep = (speed: number, dt: number): number =>
  ((speed * dt) / strideLength(speed)) * 2 * Math.PI
