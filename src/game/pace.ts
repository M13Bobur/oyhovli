import { PACE } from '../config/game'

/** Haqiqatda chizilgan kadrlar soni, `?fps` ko'rsatkichi uchun. */
export const drawn = { frames: 0 }

/**
 * Kadr qachon chizilishini belgilaydi: harakatda ~60, hech narsa o'zgarmasa ~30.
 * 90 va 120 Hz ekranda har ikkinchi kadr olinadi: oraliqlar bir tekis qoladi va telefon qizimaydi.
 */
export function createPacer() {
  const gaps: number[] = []
  let seen = -1
  let last = -Infinity
  let awakeUntil = -Infinity
  let interval = 1000 / 60
  let skips = 1

  return {
    /** `moving` — oxirgi kadrda nimadir o'zgardi, `covered` — ustida oyna ochiq. */
    due(now: number, moving: boolean, covered: boolean): boolean {
      const gap = now - seen
      if (seen >= 0 && gap > 0 && gap < 100) {
        gaps.push(gap)
        if (gaps.length > 24) gaps.shift()
      }
      seen = now
      if (covered) awakeUntil = -Infinity
      else if (moving) awakeUntil = now + PACE.tailMs
      // Ekran chastotasi: kechikkan kadrlar hisobni buzmasligi uchun o'rtacha emas, quyi chorak.
      const screen = [...gaps].sort((a, b) => a - b)[gaps.length >> 2] ?? 1000 / 60
      const target = now < awakeUntil ? PACE.activeFps : PACE.calmFps
      skips = Math.max(1, Math.ceil(1000 / screen / target - 0.25))
      interval = skips * screen
      if (now - last < interval - screen / 2) return false
      last = now
      return true
    },
    active: () => seen < awakeUntil,
    /** Ataylab tashlab ketilgan kadrlar telefon sekinligi deb hisoblanmasin: 60 ga keltirilgan tezlik. */
    fullSpeed: (fps: number) => (skips > 1 ? (fps * interval * 60) / 1000 : fps),
    /** Tuval tozalangach (o'lcham o'zgardi) keyingi kadr kutilmaydi. */
    wake(): void {
      last = -Infinity
    },
  }
}
