import { QUALITY } from '../config/game'

export interface Quality {
  dpr: number
  /** O't-o'lan va uzoqdagi daraxtlar yarmi. */
  lite: boolean
}

/**
 * Tasvir tiniqligini telefon kuchiga moslaydi. `sample` ga har oynadagi o'rtacha FPS beriladi.
 * Tiniqlikni pasaytirish yordam bermasa (masalan, quvvat tejash rejimi 30 FPS bilan cheklasa), u qaytariladi.
 */
export function createQuality(deviceRatio: number) {
  const best = Math.max(1, Math.min(deviceRatio, QUALITY.maxDpr))
  const levels = [...QUALITY.steps.filter((s) => s < best), best]
  let index = levels.findLastIndex((l) => l <= Math.max(QUALITY.startDpr, levels[0]!))
  let ceiling = levels.length - 1
  let lite = false
  let limit: number = QUALITY.slowFps
  let skip: number = QUALITY.warmup
  let slow = 0
  let fast = 0
  let before: number | null = null

  const move = (to: number) => {
    index = to
    skip = 1
    slow = fast = 0
  }
  const step = (fps: number) => {
    if (skip > 0) {
      skip--
      return
    }
    if (before !== null) {
      const helped = fps >= before * QUALITY.gain
      before = null
      if (!helped) {
        ceiling = index + 1
        move(ceiling)
        if (limit === QUALITY.slowFps) limit = QUALITY.steadyFps
        else lite = true
        return
      }
    }
    slow = fps < limit ? slow + 1 : 0
    fast = fps >= QUALITY.fastFps ? fast + 1 : 0
    if (slow >= 2) {
      if (index === 0) lite = true
      else {
        if (!lite) before = fps
        ceiling = index - 1
        move(ceiling)
      }
    } else if (fast >= 3 && index < ceiling) move(index + 1)
  }

  const read = (): Quality => ({ dpr: levels[index]!, lite })
  return { read, sample: (fps: number): Quality => (step(fps), read()) }
}
