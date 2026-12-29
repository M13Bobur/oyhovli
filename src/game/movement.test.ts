import { describe, expect, it } from 'vitest'
import { MOVE } from '../config/game'
import { FURNITURE, HOUSE, OBSTACLES, SPAWN, YARD, YARD_ITEMS, type Rect } from '../world/layout'
import { turnTowards } from './angles'
import { horizontalSpeed, speedFor, stepMotion, type Motion } from './movement'

const at = (x: number, z: number): Motion => ({ x, y: 0, z, vx: 0, vy: 0, vz: 0, heading: 0 })
const forward = { x: 0, y: 1 }
const still = { x: 0, y: 0 }

function run(m: Motion, input: { x: number; y: number }, yaw: number, seconds: number, fps: number, colliders: readonly Rect[]) {
  for (let i = 0; i < Math.round(seconds * fps); i++) stepMotion(m, input, yaw, 1 / fps, colliders)
  return m
}

const gap = (m: Motion, o: Rect) =>
  Math.hypot(Math.max(0, Math.abs(m.x - o.x) - o.w / 2), Math.max(0, Math.abs(m.z - o.z) - o.d / 2))

function seeded(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

describe('tezlik', () => {
  it('oz surilsa yurish, oxirigacha yugurish', () => {
    expect(speedFor(0)).toBe(0)
    expect(speedFor(0.7)).toBeCloseTo(MOVE.walkSpeed)
    expect(speedFor(1)).toBeCloseTo(MOVE.runSpeed)
  })

  it('kamera yo\'nalishiga nisbatan yuradi', () => {
    const away = run(at(0, 0), forward, 0, 1, 60, [])
    expect(away.z).toBeLessThan(-2)
    expect(away.x).toBeCloseTo(0)
    const right = run(at(0, 0), { x: 1, y: 0 }, 0, 1, 60, [])
    expect(right.x).toBeGreaterThan(2)
    const turned = run(at(0, 0), forward, Math.PI / 2, 1, 60, [])
    expect(turned.x).toBeLessThan(-2)
  })

  it('FPS natijani o\'zgartirmaydi', () => {
    const results = [20, 30, 60, 144].map((fps) => {
      const m = run(at(0, 0), { x: 0.5, y: 0.8 }, 0.7, 1, fps, [])
      return run(m, still, 0.7, 1, fps, [])
    })
    for (const m of results) {
      expect(m.x).toBeCloseTo(results[0]!.x, 1)
      expect(m.z).toBeCloseTo(results[0]!.z, 1)
      expect(m.heading).toBeCloseTo(results[0]!.heading, 2)
    }
  })

  it('qo\'yib yuborilganda tez to\'xtaydi', () => {
    const m = run(at(0, 0), forward, 0, 1, 60, [])
    run(m, still, 0, 0.6, 60, [])
    expect(horizontalSpeed(m)).toBe(0)
  })

  it('havodan yerga tushadi', () => {
    const m = { ...at(0, 0), y: 2 }
    run(m, still, 0, 1, 30, [])
    expect(m.y).toBe(0)
  })
})

describe("to'qnashuv", () => {
  it('devor bo\'ylab sirg\'anadi', () => {
    const wall: Rect = { x: 0, z: -2, w: 20, d: 0.2 }
    const m = run(at(0, 0), { x: 0.7, y: 0.7 }, 0, 2, 60, [wall])
    expect(m.z).toBeCloseTo(-2 + 0.1 + MOVE.radius)
    expect(m.x).toBeGreaterThan(3)
  })

  it('eshikdan xonaga kiradi', () => {
    const m = run(at(SPAWN.x, SPAWN.z), forward, 0, 1.2, 60, OBSTACLES)
    expect(m.z).toBeLessThan(HOUSE.maxZ - 0.5)
  })

  it('past devor ham to\'sadi', () => {
    const m = run(at(2.6, 1), forward, 0, 2, 60, OBSTACLES)
    expect(m.z).toBeGreaterThan(HOUSE.maxZ)
  })

  it('hech qanday to\'siqqa kirmaydi va hovlidan chiqmaydi', () => {
    const random = seeded(11)
    for (const fps of [10, 30, 60]) {
      const m = at(SPAWN.x, SPAWN.z)
      for (let i = 0; i < 400; i++) {
        const angle = random() * Math.PI * 2
        run(m, { x: Math.cos(angle), y: Math.sin(angle) }, 0, 0.5, fps, OBSTACLES)
        for (const o of OBSTACLES) expect(gap(m, o)).toBeGreaterThan(MOVE.radius - 0.02)
        expect(m.x > YARD.minX && m.x < YARD.maxX && m.z > HOUSE.minZ && m.z < YARD.maxZ).toBe(true)
      }
    }
  })

  it('har bir narsaning yoniga borish mumkin', () => {
    // Ochiq joylar bo'ylab to'lqin: 0.1 m katakda doira sig'adigan nuqtalar.
    const free = (x: number, z: number) => OBSTACLES.every((o) => gap(at(x, z), o) >= MOVE.radius)
    const key = (i: number, j: number) => `${i},${j}`
    const start: [number, number] = [Math.round(SPAWN.x * 10), Math.round(SPAWN.z * 10)]
    const seen = new Set([key(...start)])
    const queue = [start]
    for (let q = 0; q < queue.length; q++) {
      const [i, j] = queue[q]!
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as [number, number][]) {
        if (Math.abs(a) > 60 || Math.abs(b) > 100 || seen.has(key(a, b)) || !free(a / 10, b / 10)) continue
        seen.add(key(a, b))
        queue.push([a, b])
      }
    }
    for (const o of [...Object.values(FURNITURE), ...Object.values(YARD_ITEMS)]) {
      expect(queue.some(([i, j]) => gap(at(i / 10, j / 10), o) < 0.5)).toBe(true)
    }
  })
})

it('qisqa tomonga buriladi', () => {
  expect(turnTowards(3, -3, 100)).toBeCloseTo(-3 + Math.PI * 2)
})
