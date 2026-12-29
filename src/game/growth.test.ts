import { describe, expect, it } from 'vitest'
import { OBSTACLES, PLOTS } from '../world/layout'
import { MOVE } from '../config/game'
import { dayNumber, flowerState, type Flower } from './growth'
import { nearestPlot } from './plot'

const H = 3_600_000
const flower: Flower = { id: 'a', plot: 0, species: 'tulip', grownSeconds: 0, wateredAt: 0, wetUntil: 24 * H }

describe('gul o\'sishi', () => {
  it('bosqichlar 6, 24 va 48 soatda', () => {
    expect(flowerState(flower, 5.9 * H).stage).toBe('seed')
    expect(flowerState(flower, 6 * H).stage).toBe('sprout')
    expect(flowerState(flower, 24 * H).stage).toBe('bud')
    expect(flowerState({ ...flower, grownSeconds: 24 * 3600 }, 24 * H).stage).toBe('bloom')
  })

  it('qurisa to\'xtaydi, lekin orqaga qaytmaydi', () => {
    const late = flowerState(flower, 1000 * H)
    expect(late).toMatchObject({ stage: 'bud', dry: true, thirsty: true, wetHours: 0 })
  })

  it('yangi sug\'orilganini qayta so\'ramaydi', () => {
    expect(flowerState(flower, 1 * H).thirsty).toBe(false)
    expect(flowerState(flower, 5 * H).thirsty).toBe(true)
  })
})

describe('kunlar hisobi', () => {
  it('Toshkent yarim tunida almashadi', () => {
    expect(dayNumber('2026-12-29', Date.parse('2026-12-29T18:59:59Z'))).toBe(1)
    expect(dayNumber('2026-12-29', Date.parse('2026-12-29T19:00:00Z'))).toBe(2)
    expect(dayNumber('2026-12-29', Date.parse('2027-12-29T10:00:00Z'))).toBe(366)
  })
})

describe('gul joylari', () => {
  it('12 ta, har biriga chetdan yetib bo\'ladi', () => {
    expect(PLOTS).toHaveLength(12)
    PLOTS.forEach((p, i) => {
      const bed = OBSTACLES.find((o) => Math.abs(p.x - o.x) < o.w / 2 && Math.abs(p.z - o.z) < o.d / 2)!
      const side = Math.sign(p.x - bed.x)
      const edge = { x: bed.x + side * (bed.w / 2 + MOVE.radius + 0.05), z: p.z }
      expect(nearestPlot(edge.x, edge.z)).toBe(i)
    })
    expect(nearestPlot(0, 3.4)).toBeNull()
  })
})
