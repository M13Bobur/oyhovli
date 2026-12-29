const HOUR = 3_600_000
const DAY = 24 * HOUR
/** Toshkentda yozgi vaqt yo'q: doim UTC+5. */
const TASHKENT_OFFSET = 5 * HOUR

export const STAGES = ['seed', 'sprout', 'bud', 'bloom'] as const
export type Stage = (typeof STAGES)[number]
const STAGE_HOURS: Record<Stage, number> = { seed: 0, sprout: 6, bud: 24, bloom: 48 }

/** Bundan ko'p suvi bo'lsa, sug'orish taklif qilinmaydi. */
const WATER_BELOW = 20 * HOUR

export interface Flower {
  id: string
  plot: number
  species: string
  grownSeconds: number
  /** ms */
  wateredAt: number
  wetUntil: number
}

export interface FlowerState {
  stage: Stage
  wetHours: number
  dry: boolean
  thirsty: boolean
}

/** Gul faqat tuprog'i nam paytda o'sadi; qurisa to'xtaydi, lekin so'lmaydi. */
export function flowerState(flower: Flower, now: number): FlowerState {
  const wetTime = Math.max(0, Math.min(now, flower.wetUntil) - flower.wateredAt)
  const grownHours = (flower.grownSeconds * 1000 + wetTime) / HOUR
  const wetLeft = Math.max(0, flower.wetUntil - now)
  return {
    stage: STAGES.filter((s) => grownHours >= STAGE_HOURS[s]).at(-1) ?? 'seed',
    wetHours: Math.ceil(wetLeft / HOUR),
    dry: wetLeft === 0,
    thirsty: wetLeft < WATER_BELOW,
  }
}

/** Juftlashgan kun 1-kun. `startedOn` — Toshkent sanasi, YYYY-MM-DD. */
export function dayNumber(startedOn: string, now: number): number {
  return Math.max(1, Math.floor((now + TASHKENT_OFFSET) / DAY) - Date.parse(startedOn) / DAY + 1)
}
