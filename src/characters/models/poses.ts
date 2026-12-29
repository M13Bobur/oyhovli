import { MOVE } from '../../config/game'
import { clamp } from '../../game/angles'
import { LEG } from '../../game/gait'
import type { AnimationName } from '../types'

/** Bo'g'inlar burchagi (radian) va siljishi (model birligi). */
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
  /** Oldinga o'tayotgan oyoqning yerdan ko'tarilishi. */
  legLY: number
  legRY: number
  ears: number
  tailX: number
  tailY: number
}

export interface PoseContext {
  t: number
  /** Qadam fazasi va oyoq tebranishi, `gait.ts` dan. */
  phase: number
  swing: number
  vy: number
}

const REST: Pose = {
  hipY: 0, lean: 0, sway: 0, headX: 0, headZ: 0,
  armLX: 0, armLZ: 0.32, armRX: 0, armRZ: -0.32,
  legLX: 0, legRX: 0, legLY: 0, legRY: 0, ears: 0, tailX: 0, tailY: 0,
}

const { sin, cos, abs, max } = Math
const LYING = -Math.PI / 2

/** Qo'l uchun manfiy X — oldinga, chap (+X) qo'l uchun musbat Z — tashqariga. */
export const POSES: Record<AnimationName, (c: PoseContext) => Pose> = {
  idle: ({ t }) => ({
    ...REST,
    hipY: sin(t * 2.2) * 0.006,
    headZ: sin(t * 0.9) * 0.05,
    armLZ: 0.32 + sin(t * 2.2) * 0.04,
    armRZ: -0.32 - sin(t * 2.2) * 0.04,
    ears: sin(t * 1.1) * 0.05,
    tailY: sin(t * 1.8) * 0.18,
  }),
  walk: ({ phase, swing }) => {
    const s = sin(phase)
    return {
      ...REST,
      // Oyoqlar ochilganda tana pasayadi: tovon yerdan uzilmaydi.
      hipY: -LEG * (1 - cos(swing * s)),
      lean: 0.06,
      sway: s * 0.045,
      headZ: -s * 0.03,
      armLX: s * swing,
      armRX: -s * swing,
      legLX: -s * swing,
      legRX: s * swing,
      legLY: max(0, cos(phase)) * 0.045,
      legRY: max(0, -cos(phase)) * 0.045,
      ears: -0.1 - abs(s) * 0.1,
      tailX: 0.1,
      tailY: s * 0.3,
    }
  },
  run: ({ phase, swing }) => {
    const s = sin(phase)
    return {
      ...REST,
      hipY: abs(s) * 0.06,
      lean: 0.24,
      sway: s * 0.05,
      headX: -0.14,
      headZ: -s * 0.03,
      armLX: s * 1.15 - 0.25,
      armRX: -s * 1.15 - 0.25,
      armLZ: 0.42,
      armRZ: -0.42,
      legLX: -s * swing,
      legRX: s * swing,
      legLY: max(0, cos(phase)) * 0.09,
      legRY: max(0, -cos(phase)) * 0.09,
      ears: -0.42 - abs(s) * 0.16,
      tailX: 0.3,
      tailY: s * 0.35,
    }
  },
  jump: ({ t, vy }) => {
    const rise = clamp(vy / MOVE.jumpSpeed, -1, 1)
    return {
      ...REST,
      lean: 0.08,
      headX: -rise * 0.18,
      armLX: -0.35,
      armRX: -0.35,
      armLZ: 1.35 - rise * 0.35 + sin(t * 16) * 0.08,
      armRZ: -1.35 + rise * 0.35 - sin(t * 16) * 0.08,
      legLX: -0.55 - rise * 0.25,
      legRX: 0.35 + rise * 0.3,
      legLY: 0.05,
      legRY: 0.02,
      ears: -rise * 0.45,
      tailX: -rise * 0.4,
    }
  },
  sit: ({ t }) => ({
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
  // Chalqancha: tana orqaga yotadi, qo'llar qorinda, dum oyoqlar orasida.
  lie: ({ t }) => ({
    ...REST,
    hipY: 0.23 + sin(t * 1.6) * 0.008,
    lean: LYING,
    headX: 0.3,
    headZ: sin(t * 0.5) * 0.08,
    armLX: -0.75,
    armRX: -0.75,
    armLZ: -0.5,
    armRZ: 0.5,
    legLX: LYING - 0.12 + sin(t * 1.3) * 0.05,
    legRX: LYING - 0.12 - sin(t * 1.3) * 0.05,
    ears: 0.1,
    tailX: -1.25,
    tailY: sin(t * 1.2) * 0.1,
  }),
  hug: ({ t }) => ({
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
  wave: ({ t }) => ({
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

export function mixPose(from: Pose, to: Pose, amount: number): Pose {
  const mixed = { ...from }
  for (const key in mixed) {
    const k = key as keyof Pose
    mixed[k] = from[k] + (to[k] - from[k]) * amount
  }
  return mixed
}

export const smoothstep = (value: number, from: number, to: number): number => {
  const x = clamp((value - from) / (to - from), 0, 1)
  return x * x * (3 - 2 * x)
}

/** idle → walk → run tezlikka qarab uzluksiz aralashadi. */
export function locomotionPose(c: PoseContext, speed: number): Pose {
  const walk = POSES.walk(c)
  if (speed < 0.5) return mixPose(POSES.idle(c), walk, smoothstep(speed, 0, 0.5))
  return mixPose(walk, POSES.run(c), smoothstep(speed, MOVE.walkSpeed, MOVE.runSpeed))
}
