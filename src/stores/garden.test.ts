import { describe, expect, it } from 'vitest'
import type { Flower } from '../game/growth'
import { gardenAction } from './garden'

const H = 3_600_000
const at = (species: string, grownHours: number, hoursLater = 0) => {
  const flower: Flower = { id: 'a', plot: 0, species, grownSeconds: grownHours * 3600, wateredAt: 0, wetUntil: 24 * H }
  return gardenAction({ loaded: true, flowers: [flower], now: hoursLater * H, target: 0, picking: null, busy: false, error: null })
}

describe('gulzordagi harakat', () => {
  it('pishgan sabzavot yig\'iladi, qurigan bo\'lsa ham', () => {
    expect(at('tomato', 48)).toBe('harvest')
    expect(at('pumpkin', 48, 100)).toBe('harvest')
  })

  it('pishmagan sabzavot faqat sug\'oriladi', () => {
    expect(at('tomato', 40)).toBeNull()
    expect(at('tomato', 10, 30)).toBe('water')
  })

  it('ochilgan gul joyida qoladi', () => {
    expect(at('tulip', 100)).toBeNull()
    expect(at('tulip', 100, 30)).toBe('water')
  })
})
