import { ANIMATION_NAMES, type AnimationName, type AnimationState } from '../characters/types'
import { SYNC } from '../config/game'
import { floorAt, UPPER, YARD } from '../world/layout'
import { angleDelta, clamp } from './angles'
import type { PlayerSnapshot } from './snapshot'

interface Sample extends PlayerSnapshot {
  /** Yuboruvchining soati, ms. */
  t: number
}

export interface RemotePose extends AnimationState {
  x: number
  y: number
  z: number
  heading: number
}

const POSTURES: ReadonlySet<AnimationName> = new Set(['sit', 'lie', 'hug', 'wave'])
const INTERVAL_MS = 1000 / SYNC.rate

/** Tarmoqdan kelgan xabarni tekshiradi: buzuq qiymat sahnaga o'tmaydi. */
export function parseSample(value: unknown): Sample | null {
  if (typeof value !== 'object' || value === null) return null
  const v = value as Record<string, unknown>
  const { x, y, z, heading, speed, t, animation } = v
  if (![x, y, z, heading, speed, t].every(Number.isFinite)) return null
  if (!ANIMATION_NAMES.includes(animation as AnimationName)) return null
  return {
    x: clamp(x as number, YARD.minX, YARD.maxX),
    y: clamp(y as number, 0, UPPER + 2),
    z: clamp(z as number, YARD.minZ, YARD.maxZ),
    heading: heading as number,
    speed: clamp(speed as number, 0, 6),
    t: t as number,
    animation: animation as AnimationName,
  }
}

/** Sekundiga bir necha marta keladigan holatdan silliq harakat: sherik biroz o'tmishda chiziladi. */
export function createRemoteTrack() {
  let samples: Sample[] = []
  /** Mening soatim − yuboruvchi soati, eng tez yetib kelgan xabar bo'yicha. */
  let offset: number | null = null
  return {
    clear(): void {
      samples = []
      offset = null
    },
    push(sample: Sample, now: number): void {
      const lag = now - sample.t
      if (offset === null || Math.abs(lag - offset) > 3000) {
        // Yangi yuboruvchi yoki soat o'zgargan: eski nuqtalar bilan solishtirib bo'lmaydi.
        samples = []
        offset = lag
      } else {
        offset = Math.min(offset + 2, lag)
      }
      const last = samples.at(-1)
      if (last) {
        if (sample.t <= last.t) return
        if (Math.hypot(sample.x - last.x, sample.z - last.z) > SYNC.snapDistance) samples = []
        // Tik turganda xabar kelmaydi: harakat eski nuqtadan emas, hozirgina boshlangan.
        else if (sample.t - last.t > INTERVAL_MS * 2) samples.push({ ...last, t: sample.t - INTERVAL_MS })
      }
      samples.push(sample)
      if (samples.length > 40) samples.shift()
    },
    read(now: number): RemotePose | null {
      const first = samples[0]
      if (!first || offset === null) return null
      const time = now - offset - SYNC.delayMs
      while (samples.length > 1 && samples[1]!.t <= time) samples.shift()
      const a = samples[0]!
      const b = samples[1]
      if (!b || time <= a.t) {
        // Keyingi xabar kelmadi: joyida turadi, yurish animatsiyasi havoda qolib ketmaydi.
        const settled = !b && time - a.t > INTERVAL_MS
        const name = settled && !POSTURES.has(a.animation) ? 'idle' : a.animation
        return { x: a.x, y: settled && name === 'idle' ? floorAt(a.x, a.z, a.y) : a.y, z: a.z, heading: a.heading, name, speed: settled ? 0 : a.speed, vy: 0 }
      }
      const span = b.t - a.t
      const k = (time - a.t) / span
      const mix = (from: number, to: number) => from + (to - from) * k
      return {
        x: mix(a.x, b.x),
        y: mix(a.y, b.y),
        z: mix(a.z, b.z),
        heading: a.heading + angleDelta(a.heading, b.heading) * k,
        name: k < 0.5 ? a.animation : b.animation,
        speed: mix(a.speed, b.speed),
        vy: ((b.y - a.y) / span) * 1000,
      }
    },
  }
}
