import { describe, expect, it } from 'vitest'
import { QUALITY } from '../config/game'
import { createQuality, type Quality } from './quality'

const run = (ratio: number, fps: (q: Quality) => number, windows = 60) => {
  const quality = createQuality(ratio)
  for (let i = 0; i < windows; i++) quality.sample(fps(quality.read()))
  return quality.read()
}

describe('tasvir sifati', () => {
  it('kuchli telefon eng tiniq darajaga chiqadi', () => {
    expect(createQuality(3).read()).toEqual({ dpr: 2, lite: false })
    expect(run(3, () => 60)).toEqual({ dpr: QUALITY.maxDpr, lite: false })
    expect(run(2, () => 60).dpr).toBe(2)
    expect(run(1, () => 60).dpr).toBe(1)
  })

  it('ochilishdagi qisqa sekinlik tiniqlikni tushirmaydi', () => {
    const quality = createQuality(3)
    for (const fps of [5, 20, 60, 60]) quality.sample(fps)
    expect(quality.read().dpr).toBe(2)
  })

  it('30 FPS bilan cheklangan telefonda tiniqlik saqlanadi', () => {
    expect(run(3, () => 30)).toEqual({ dpr: 2, lite: false })
  })

  it('ekran kartasi sust bo\'lsa, yetarli tezlikkacha pasayadi', () => {
    expect(run(3, ({ dpr }) => Math.min(60, 100 / dpr ** 2))).toEqual({ dpr: 1.5, lite: false })
  })

  it('juda sust telefonda o\'t-o\'lan ham kamayadi', () => {
    expect(run(2.6, () => 15).lite).toBe(true)
    expect(run(2.6, ({ dpr }) => 30 / dpr ** 2)).toEqual({ dpr: 1, lite: true })
  })
})
