import { describe, expect, it } from 'vitest'
import { GAME } from '../config/game'
import { BOUNDS, FURNITURE, OBSTACLES, SPAWN, YARD_ITEMS } from '../world/layout'
import { advance, turnTowards, type Mover } from './movement'
import { createNavigator, type Point } from './navigation'

const nav = createNavigator(BOUNDS, OBSTACLES, GAME.playerRadius, GAME.navCell, SPAWN)

function expectClear(from: Point, path: Point[]) {
  let a = from
  for (const b of path) {
    for (let t = 0; t <= 1; t += 0.02) {
      const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
      expect(nav.isFree(p), `to'siq ichida: ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`).toBe(true)
    }
    a = b
  }
}

describe("yo'l topish", () => {
  it("boshlang'ich nuqta bo'sh", () => {
    expect(nav.isFree(SPAWN)).toBe(true)
  })

  it('hovlidan xonaga eshik orqali kiradi', () => {
    const goal = { x: 0, z: -4.5 }
    const path = nav.findPath({ x: -1, z: 7.5 }, goal)
    expect(path.at(-1)).toEqual(goal)
    expectClear({ x: -1, z: 7.5 }, path)
  })

  it('devor orqasidagi nuqtaga aylanib boradi', () => {
    const from = { x: 3, z: 1 }
    const path = nav.findPath(from, { x: 2.5, z: -1.5 })
    expect(path.length).toBeGreaterThan(1)
    expectClear(from, path)
  })

  it('har bir mebel yoniga yetib boradi', () => {
    for (const item of [...Object.values(FURNITURE), ...Object.values(YARD_ITEMS)]) {
      const path = nav.findPath(SPAWN, item)
      const end = path.at(-1)!
      expectClear(SPAWN, path)
      const gapX = Math.abs(end.x - item.x) - item.w / 2
      const gapZ = Math.abs(end.z - item.z) - item.d / 2
      expect(Math.max(gapX, gapZ)).toBeLessThan(1)
    }
  })

  it('panjaradan tashqariga chiqmaydi', () => {
    const path = nav.findPath(SPAWN, { x: 50, z: 50 })
    expectClear(SPAWN, path)
  })

  it('tasodifiy nuqtalar orasida to\'siqqa kirmaydi', () => {
    let seed = 7
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let from: Point = SPAWN
    for (let i = 0; i < 150; i++) {
      const to = { x: -5 + random() * 10, z: -7 + random() * 16 }
      const path = nav.findPath(from, to)
      expectClear(from, path)
      from = path.at(-1) ?? from
    }
  })
})

describe('harakat', () => {
  it("yo'l oxirida aniq to'xtaydi", () => {
    const m: Mover = { x: 0, z: 0, heading: 0, path: [{ x: 1, z: 0 }, { x: 1, z: 1 }] }
    let frames = 0
    while (advance(m, 2, 12, 1 / 30) && frames < 100) frames++
    expect(m).toMatchObject({ x: 1, z: 1, path: [] })
    expect(frames).toBeGreaterThan(25)
  })

  it('qisqa tomonga buriladi', () => {
    expect(turnTowards(3, -3, 100)).toBeCloseTo(-3 + Math.PI * 2)
  })
})
