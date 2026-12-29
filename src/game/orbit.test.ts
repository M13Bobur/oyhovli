import { describe, expect, it } from 'vitest'
import { CAMERA } from '../config/game'
import { CAMERA_BLOCKERS, focusCeiling, isIndoors, OBSTACLES, SEATS, SPAWN, UPPER } from '../world/layout'
import { angleDelta } from './angles'
import { horizontalSpeed, stepMotion, type Motion } from './movement'
import { createOrbit, fadeFor, stepOrbit, type LookInput } from './orbit'

const rest: LookInput = { dx: 0, dy: 0, zoom: 1, active: false }
const subject = { x: 0, y: 0, z: 0, heading: 0, speed: 0, indoors: false }

describe('kamera', () => {
  it('personaj orqasida, yelkadan yuqorida turadi', () => {
    const o = createOrbit({ x: 0, z: 0, heading: 0 })
    const p = stepOrbit(o, rest, 1, subject, 1 / 60, [])
    expect(p.z).toBeLessThan(-3)
    expect(p.y).toBeGreaterThan(CAMERA.focusHeight)
  })

  it('to\'liq aylanadi, yuqori-past burchagi cheklangan', () => {
    const o = createOrbit({ x: 0, z: 0, heading: 0 })
    const start = o.yaw
    for (let i = 0; i < 200; i++) stepOrbit(o, { ...rest, dx: 20, dy: 20, active: true }, 1, subject, 1 / 60, [])
    expect(start - o.yaw).toBeGreaterThan(Math.PI * 2)
    expect(o.pitch).toBe(CAMERA.maxPitch)
  })

  it('sudrash paytida o\'zi burilmaydi, yugurganda sekin orqaga o\'tadi', () => {
    const o = createOrbit({ x: 0, z: 0, heading: 0 })
    const running = { ...subject, heading: 1.2, speed: 3.8 }
    const before = o.yaw
    for (let i = 0; i < 180; i++) stepOrbit(o, { ...rest, active: true }, 1, running, 1 / 60, [])
    expect(o.yaw).toBe(before)
    for (let i = 0; i < 60; i++) stepOrbit(o, rest, 1, running, 1 / 60, [])
    expect(Math.abs(angleDelta(o.yaw, 1.2 + Math.PI))).toBeGreaterThan(0.6)
    for (let i = 0; i < 600; i++) stepOrbit(o, rest, 1, running, 1 / 60, [])
    expect(Math.abs(angleDelta(o.yaw, 1.2 + Math.PI))).toBeLessThan(0.05)
  })

  it('tik turganda va yurganda o\'zi burilmaydi', () => {
    const o = createOrbit({ x: 0, z: 0, heading: 0 })
    const before = o.yaw
    for (let i = 0; i < 300; i++) stepOrbit(o, rest, 1, { ...subject, heading: 1, speed: 1.6 }, 1 / 60, [])
    expect(o.yaw).toBe(before)
  })

  it('xona ichida yaqinroq', () => {
    const o = createOrbit({ x: 0, z: 0, heading: 0 })
    for (let i = 0; i < 300; i++) stepOrbit(o, rest, 1, { ...subject, indoors: true }, 1 / 60, [])
    expect(o.distance).toBeCloseTo(CAMERA.startDistance * CAMERA.indoorScale, 1)
  })

  it('yaqin masofada personaj xiralashadi', () => {
    expect(fadeFor(3)).toBe(1)
    expect(fadeFor(0.4)).toBe(0)
  })

  it.each([
    ['hovlidan', { ...SPAWN, y: 0 }],
    ['zinadan', { x: -3.6, z: -8.3, y: 0 }],
    ['ikkinchi qavatdan', { x: 1.7, z: -5, y: UPPER }],
  ])('devor, mebel va yer ichiga hech qachon kirmaydi: %s', (_, start) => {
    let seed = 5
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const m: Motion = { ...start, vx: 0, vy: 0, vz: 0, heading: Math.PI }
    const o = createOrbit(m)
    let input = { x: 0, y: 1 }
    for (let i = 0; i < 40000; i++) {
      if (i % 25 === 0) {
        const a = random() * Math.PI * 2
        input = { x: Math.cos(a), y: Math.sin(a) }
      }
      const dt = i % 3 === 0 ? 1 / 15 : 1 / 60
      stepMotion(m, input, o.yaw, dt, OBSTACLES, random() < 0.02)
      const look = { dx: (random() - 0.5) * 60, dy: (random() - 0.5) * 60, zoom: 0.9 + random() * 0.21, active: true }
      const indoors = isIndoors(m.x, m.z, m.y)
      const p = stepOrbit(o, look, 1, { ...m, speed: horizontalSpeed(m), indoors, ceiling: indoors ? focusCeiling(m.x) : undefined }, dt, CAMERA_BLOCKERS)
      if (!(p.y > CAMERA.minHeight - 1e-6)) expect.fail(`kamera juda past: ${JSON.stringify(p)}`)
      const inside = CAMERA_BLOCKERS.find((b) =>
        Math.abs(p.x - b.x) < b.w / 2 + 0.17 && Math.abs(p.z - b.z) < b.d / 2 + 0.17 && p.y > b.y0 - 0.17 && p.y < b.y1 + 0.17)
      if (inside) expect.fail(`kamera to'siq ichida: ${JSON.stringify({ p, inside })}`)
    }
  }, 20000)

  it('karavotda yotganda kamera tiqilib qolmaydi', () => {
    for (const seat of SEATS.filter((v) => v.lying)) {
      const subject = {
        x: seat.x, y: seat.y - CAMERA.lyingDrop, z: seat.z, heading: seat.heading, speed: 0, indoors: true, ceiling: focusCeiling(seat.x),
      }
      const o = createOrbit(subject)
      Object.assign(o, { yaw: seat.heading, pitch: CAMERA.lyingPitch })
      o.focus.y = subject.y + CAMERA.focusHeight
      for (let i = 0; i < 180; i++) stepOrbit(o, { dx: 0, dy: 0, zoom: 1, active: false }, 1, subject, 1 / 60, CAMERA_BLOCKERS)
      expect(o.distance).toBeGreaterThan(CAMERA.fadeStart + 0.5)
    }
  })
})
