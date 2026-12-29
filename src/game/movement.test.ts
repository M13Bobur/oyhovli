import { describe, expect, it } from 'vitest'
import { CHARACTER_SCALE, MOVE } from '../config/game'
import {
  BORDERS, floorAt, FURNITURE, HOUSE, LOFT, LOFT_FURNITURE, OBSTACLES, SEATS, SPAWN, STAIRS, TREES, UPPER, YARD, YARD_ITEMS, type Rect,
} from '../world/layout'
import { inWay, type Obstacle } from './collision'
import { turnTowards } from './angles'
import { LEG, phaseStep, swingAngle } from './gait'
import { glideTo, nearestSeat } from './seat'
import { createSnapshotFeed, type PlayerSnapshot } from './snapshot'
import { horizontalSpeed, isGrounded, speedFor, stepMotion, type Motion } from './movement'

const at = (x: number, z: number): Motion => ({ x, y: 0, z, vx: 0, vy: 0, vz: 0, heading: 0 })
const forward = { x: 0, y: 1 }
const still = { x: 0, y: 0 }

function run(m: Motion, input: { x: number; y: number }, yaw: number, seconds: number, fps: number, colliders: readonly Obstacle[]) {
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

describe('sakrash', () => {
  it('FPS qanday bo\'lsa ham bir xil balandlikka chiqadi va qaytib tushadi', () => {
    const peaks = [20, 30, 60, 144].map((fps) => {
      const m = at(0, 0)
      let peak = 0
      stepMotion(m, still, 0, 1 / fps, [], true)
      expect(isGrounded(m)).toBe(false)
      for (let i = 0; i < fps; i++) {
        peak = Math.max(peak, m.y)
        stepMotion(m, still, 0, 1 / fps, [])
      }
      expect(isGrounded(m)).toBe(true)
      return peak
    })
    for (const peak of peaks) expect(Math.abs(peak - 0.69)).toBeLessThan(0.03)
  })

  it('havoda ikkinchi marta sakramaydi', () => {
    const m = at(0, 0)
    stepMotion(m, still, 0, 0.1, [], true)
    const before = m.vy
    stepMotion(m, still, 0, 0.01, [], true)
    expect(m.vy).toBeLessThan(before)
  })
})

describe('o\'rindiqlar', () => {
  it('har biriga yetib o\'tirib, bo\'sh joyga turish mumkin', () => {
    for (const seat of SEATS) {
      const m = { ...at(seat.exitX, seat.exitZ), y: seat.floor }
      expect(floorAt(m.x, m.z, m.y)).toBe(seat.floor)
      for (const o of OBSTACLES) if (inWay(o, m.y)) expect(gap(m, o)).toBeGreaterThanOrEqual(MOVE.radius - 1e-9)
      expect(nearestSeat(m, SEATS)).toBe(seat)
      let frames = 0
      while (!glideTo(m, seat.x, seat.y, seat.z, seat.heading, 1 / 30)) expect(frames++).toBeLessThan(30)
      expect(m).toMatchObject({ x: seat.x, y: seat.y, z: seat.z })
    }
  })
})

it('tayanch oyoq yerda sirpanmaydi', () => {
  for (const speed of [0.6, MOVE.walkSpeed, MOVE.runSpeed]) {
    const dt = 1e-4
    const angle = swingAngle(speed) * Math.sin(phaseStep(speed, dt))
    const footSpeed = (LEG * CHARACTER_SCALE * Math.sin(angle)) / dt
    expect(footSpeed).toBeCloseTo(speed, 2)
  }
})

it('holat sekundiga ko\'pi bilan 5 marta va faqat o\'zgarganda tarqaladi', () => {
  const feed = createSnapshotFeed(5)
  const got: PlayerSnapshot[] = []
  feed.subscribe((s) => got.push(s))
  const state: PlayerSnapshot = { x: 0, y: 0, z: 0, heading: 7, speed: 1, animation: 'walk' }
  for (let i = 0; i < 60; i++) feed.update(1 / 60, { ...state, x: i / 10 })
  expect(got).toHaveLength(5)
  expect(Math.abs(got[0]!.heading)).toBeLessThanOrEqual(3.15)
  for (let i = 0; i < 120; i++) feed.update(1 / 60, { ...state, x: 9, speed: 0, animation: 'idle' })
  expect(got).toHaveLength(6)
  expect(got.at(-1)).toMatchObject({ x: 9, animation: 'idle' })
})

describe("to'qnashuv", () => {
  it('devor bo\'ylab sirg\'anadi', () => {
    const wall: Rect = { x: 0, z: -2, w: 20, d: 0.2 }
    const m = run(at(0, 0), { x: 0.7, y: 0.7 }, 0, 2, 60, [wall])
    expect(m.z).toBeCloseTo(-2 + 0.1 + MOVE.radius)
    expect(m.x).toBeGreaterThan(3)
  })

  it('eshikdan xonaga kiradi', () => {
    const m = run(at(SPAWN.x, SPAWN.z), forward, 0, 4, 60, OBSTACLES)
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
        for (const o of OBSTACLES) if (inWay(o, m.y)) expect(gap(m, o)).toBeGreaterThan(MOVE.radius - 0.02)
        expect(m.x > YARD.minX && m.x < YARD.maxX && m.z > YARD.minZ && m.z < YARD.maxZ).toBe(true)
      }
    }
  })

  it('har bir narsaning yoniga borish mumkin', () => {
    // Ochiq joylar bo'ylab to'lqin: 0.1 m katakda doira sig'adigan nuqtalar, zina orqali ikkinchi qavatgacha.
    const free = (x: number, z: number, y: number) => OBSTACLES.every((o) => !inWay(o, y) || gap(at(x, z), o) >= MOVE.radius)
    type Node = [number, number, number]
    const key = ([i, j, y]: Node) => `${i},${j},${Math.round(y)}`
    const start: Node = [Math.round(SPAWN.x * 10), Math.round(SPAWN.z * 10), 0]
    const seen = new Set([key(start)])
    const queue = [start]
    for (let q = 0; q < queue.length; q++) {
      const [i, j, y] = queue[q]!
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as [number, number][]) {
        const next: Node = [a, b, floorAt(a / 10, b / 10, y)]
        if (Math.abs(a) > YARD.maxX * 10 || b < YARD.minZ * 10 || b > YARD.maxZ * 10 || seen.has(key(next)) || !free(a / 10, b / 10, next[2])) continue
        // Ikkinchi qavatdan pastga yiqilib tushadigan joy bo'lmasin.
        expect(Math.abs(next[2] - y)).toBeLessThan(0.3)
        seen.add(key(next))
        queue.push(next)
      }
    }
    const things = [
      ...Object.values(FURNITURE), ...Object.values(YARD_ITEMS), ...Object.values(BORDERS),
      ...TREES.map((t) => ({ ...t, w: 0.6, d: 0.6 })), ...Object.values(LOFT_FURNITURE),
    ]
    for (const o of things) {
      const level = 'base' in o ? UPPER : 0
      if (!queue.some(([i, j, y]) => y === level && gap(at(i / 10, j / 10), o) < 0.5)) expect.fail(`yetib bo'lmaydi: ${JSON.stringify(o)}`)
    }
  })
})

describe('ikkinchi qavat', () => {
  const middle = (STAIRS.z0 + STAIRS.z1) / 2

  it('zinadan yugurib chiqadi va qaytib tushadi, yo\'lda havoda qolmaydi', () => {
    for (const fps of [15, 30, 60]) {
      const m = at(STAIRS.x0 - 0.4, middle)
      const climb = (x: number, frames: number) => {
        for (let i = 0; i < frames; i++) {
          stepMotion(m, { x, y: 0 }, 0, 1 / fps, OBSTACLES)
          expect(isGrounded(m)).toBe(true)
        }
      }
      climb(1, fps * 1.4)
      expect(m.y).toBe(UPPER)
      expect(m.x).toBeGreaterThan(LOFT.edgeX)
      climb(-1, fps * 1.6)
      expect(m.y).toBe(0)
      expect(m.x).toBeLessThan(STAIRS.x0)
    }
  })

  it('panjaradan sakrab ham oshib bo\'lmaydi, tushsa yana o\'z qavatiga tushadi', () => {
    const m = { ...at(-1, LOFT.edgeZ + 0.6), y: UPPER }
    for (let i = 0; i < 200; i++) stepMotion(m, forward, 0, 1 / 60, OBSTACLES, i % 50 === 0)
    expect(m.y).toBeGreaterThanOrEqual(UPPER)
    run(m, still, 0, 1, 60, OBSTACLES)
    expect(m.y).toBe(UPPER)
    expect(m.z).toBeGreaterThan(LOFT.edgeZ)
  })

  it('pastdagi narsalar yuqoridagini to\'smaydi va aksincha', () => {
    const below = run(at(0, -1), { x: 0, y: 1 }, 0, 0.8, 60, OBSTACLES)
    expect(below).toMatchObject({ y: 0 })
    expect(below.z).toBeLessThan(-2)
    // Ayvon devori (z = 0) ustidan yotoqqa o'tadi.
    const above = run({ ...at(1.9, -0.9), y: UPPER }, { x: 0, y: -1 }, 0, 0.6, 60, OBSTACLES)
    expect(above.z).toBeGreaterThan(0.4)
  })
})

it('qisqa tomonga buriladi', () => {
  expect(turnTowards(3, -3, 100)).toBeCloseTo(-3 + Math.PI * 2)
})
