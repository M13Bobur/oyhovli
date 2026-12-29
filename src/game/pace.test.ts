import { describe, expect, it } from 'vitest'
import { createPacer } from './pace'

/** Berilgan chastotali ekranda ikki soniya yurgizib, oxirgi soniyadagi kadrlarni sanaydi. */
function run(hz: number, moving: boolean, covered = false) {
  const pacer = createPacer()
  const times: number[] = []
  for (let i = 0; i < hz * 2; i++) {
    const now = 1000 + (i * 1000) / hz
    if (pacer.due(now, moving, covered) && i >= hz) times.push(now)
  }
  return { count: times.length, times, pacer }
}

describe('kadr chastotasi', () => {
  it.each([[60, 60], [120, 60], [90, 45], [144, 48], [30, 30]])('%i Hz ekranda harakatda %i kadr', (hz, want) => {
    expect(Math.abs(run(hz, true).count - want)).toBeLessThanOrEqual(1)
  })

  it.each([60, 90, 120, 30])('%i Hz ekranda jim turganda 30 kadr', (hz) => {
    expect(Math.abs(run(hz, false).count - 30)).toBeLessThanOrEqual(1)
  })

  it('oyna ochiq bo\'lsa, sherik harakatlansa ham 30 kadr', () => {
    expect(Math.abs(run(60, true, true).count - 30)).toBeLessThanOrEqual(1)
  })

  it('oraliqlar bir tekis', () => {
    const { times } = run(120, true)
    const gaps = times.slice(1).map((t, i) => t - times[i]!)
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(0.01)
  })

  it('harakat boshlanganda darhol, tugagach biroz keyin sekinlashadi', () => {
    const pacer = createPacer()
    let now = 0
    const frames = (ms: number, moving: boolean) => {
      let n = 0
      for (const end = now + ms; now < end; now += 1000 / 60) if (pacer.due(now, moving, false)) n++
      return n
    }
    frames(1000, false)
    expect(frames(200, true)).toBeGreaterThanOrEqual(11)
    expect(pacer.active()).toBe(true)
    frames(1000, false)
    expect(pacer.active()).toBe(false)
  })

  it('tashlab ketilgan kadrlar sekinlik hisoblanmaydi', () => {
    expect(run(90, true).pacer.fullSpeed(45)).toBeCloseTo(60, 0)
    expect(run(60, true).pacer.fullSpeed(33)).toBe(33)
  })
})
