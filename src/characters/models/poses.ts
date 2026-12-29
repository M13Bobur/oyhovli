import type { AnimationName } from '../types'

/** Bo'g'inlar burchagi (radian) va tana siljishi (metr). */
export interface Pose {
  hipY: number
  lean: number
  sway: number
  headX: number
  headZ: number
  armLX: number
  armLZ: number
  armRX: number
  armRZ: number
  legLX: number
  legRX: number
  ears: number
  tailX: number
  tailY: number
}

const REST: Pose = {
  hipY: 0, lean: 0, sway: 0, headX: 0, headZ: 0,
  armLX: 0, armLZ: 0.32, armRX: 0, armRZ: -0.32,
  legLX: 0, legRX: 0, ears: 0, tailX: 0, tailY: 0,
}

const { sin, abs } = Math

/** Qo'l uchun manfiy X — oldinga, chap (+X) qo'l uchun musbat Z — tashqariga. */
export const POSES: Record<AnimationName, (t: number) => Pose> = {
  idle: (t) => ({
    ...REST,
    hipY: sin(t * 2.2) * 0.008,
    headZ: sin(t * 0.9) * 0.05,
    armLZ: 0.32 + sin(t * 2.2) * 0.04,
    armRZ: -0.32 - sin(t * 2.2) * 0.04,
    ears: sin(t * 1.1) * 0.05,
    tailY: sin(t * 1.8) * 0.18,
  }),
  walk: (t) => {
    const s = sin(t * 10.5)
    return {
      ...REST,
      hipY: abs(s) * 0.045,
      lean: 0.09,
      sway: s * 0.05,
      headZ: -s * 0.035,
      armLX: s * 0.75,
      armRX: -s * 0.75,
      legLX: -s * 0.8,
      legRX: s * 0.8,
      ears: -0.15 - abs(s) * 0.2,
      tailX: 0.1,
      tailY: s * 0.3,
    }
  },
  sit: (t) => ({
    ...REST,
    hipY: -0.17 + sin(t * 2) * 0.006,
    lean: -0.06,
    headZ: sin(t * 0.8) * 0.07,
    armLX: -0.55,
    armRX: -0.55,
    armLZ: 0.12,
    armRZ: -0.12,
    legLX: -1.4 + sin(t * 1.6) * 0.06,
    legRX: -1.4 - sin(t * 1.6) * 0.06,
    tailX: 0.35,
    tailY: sin(t * 1.4) * 0.25,
  }),
  hug: (t) => ({
    ...REST,
    hipY: 0.01,
    lean: 0.13,
    sway: sin(t * 2.4) * 0.05,
    headX: 0.1,
    headZ: 0.2,
    armLX: -1.45,
    armRX: -1.45,
    armLZ: -0.42,
    armRZ: 0.42,
    ears: -0.18,
    tailY: sin(t * 7) * 0.4,
  }),
  wave: (t) => ({
    ...REST,
    hipY: abs(sin(t * 4)) * 0.02,
    sway: -0.05,
    headZ: -0.12,
    armLX: -0.2,
    armLZ: 1.85 + sin(t * 9) * 0.4,
    ears: sin(t * 9) * 0.08,
    tailY: sin(t * 5) * 0.35,
  }),
}
