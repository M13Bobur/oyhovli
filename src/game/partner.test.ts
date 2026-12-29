import { describe, expect, it } from 'vitest'
import { HUG, MOVE, SYNC } from '../config/game'
import { OBSTACLES } from '../world/layout'
import { hugSpots, parseSpot } from './hug'
import { createRemoteTrack, parseSample } from './interpolation'

const sample = (t: number, x: number, extra = {}) =>
  parseSample({ t, x, y: 0, z: 5, heading: 0, speed: 1.6, animation: 'walk', ...extra })!

describe('sherik harakati', () => {
  it('notekis kelgan xabarlardan silliq harakat chiqaradi', () => {
    const track = createRemoteTrack()
    const messages = Array.from({ length: 25 }, (_, i) => ({
      arrive: 5000 + i * 200 + ((i * 37) % 80),
      data: sample(i * 200, i * 0.32),
    }))
    let last: number | null = null
    let largest = 0
    for (let now = 5000; now < 9500; now += 16) {
      while (messages[0] && messages[0].arrive <= now) track.push(messages.shift()!.data, now)
      const pose = track.read(now)
      if (!pose) continue
      if (last !== null) {
        expect(pose.x).toBeGreaterThanOrEqual(last - 1e-9)
        largest = Math.max(largest, pose.x - last)
      }
      last = pose.x
    }
    // 1.6 m/s da bir kadr 0.026 m.
    expect(largest).toBeLessThan(0.06)
  })

  it('uzoq turib qo\'zg\'alganda sakrab ketmaydi', () => {
    const track = createRemoteTrack()
    track.push(sample(0, 0, { speed: 0, animation: 'idle' }), 1000)
    track.push(sample(10_000, 0.3), 11_000)
    expect(track.read(11_000)!.x).toBeLessThan(0.05)
    expect(track.read(11_000 + SYNC.delayMs)!.x).toBeCloseTo(0.3)
  })

  it('xabar uzilsa joyida to\'xtaydi, o\'tirgan bo\'lsa o\'tirib turadi', () => {
    const track = createRemoteTrack()
    track.push(sample(0, 1), 0)
    expect(track.read(5000)).toMatchObject({ x: 1, name: 'idle', speed: 0 })
    track.push(sample(5000, 1, { animation: 'sit', y: 0.45, speed: 0 }), 5000)
    expect(track.read(60_000)).toMatchObject({ name: 'sit', y: 0.45 })
  })

  it('uzoqqa ko\'chsa sirg\'anmaydi, burchak qisqa tomondan buriladi', () => {
    const track = createRemoteTrack()
    track.push(sample(0, -6), 0)
    track.push(sample(200, 6), 200)
    expect(track.read(210)!.x).toBe(6)
    const turn = createRemoteTrack()
    turn.push(sample(0, 0, { heading: 3 }), 0)
    turn.push(sample(200, 0, { heading: -3 }), 200)
    expect(Math.cos(turn.read(100 + SYNC.delayMs)!.heading)).toBeCloseTo(-1, 2)
  })

  it('buzuq xabarni rad etadi', () => {
    expect(parseSample(null)).toBeNull()
    expect(parseSample({ t: 0, x: NaN, y: 0, z: 0, heading: 0, speed: 0, animation: 'walk' })).toBeNull()
    expect(parseSample({ t: 0, x: 0, y: 0, z: 0, heading: 0, speed: 0, animation: 'fly' })).toBeNull()
    expect(sample(0, 9999).x).toBeLessThan(20)
  })
})

describe('quchoqlash joyi', () => {
  it('yuzma-yuz va belgilangan oraliqda', () => {
    const spots = hugSpots({ x: 0, z: 0 }, { x: 1.4, z: 0 }, [])!
    expect(spots.b.x - spots.a.x).toBeCloseTo(HUG.gap)
    expect(Math.sin(spots.a.heading)).toBeCloseTo(1)
    expect(Math.sin(spots.b.heading)).toBeCloseTo(-1)
  })

  it('ustma-ust turganda ham ishlaydi', () => {
    const spots = hugSpots({ x: 0, z: 3.4 }, { x: 0, z: 3.4 }, OBSTACLES)!
    expect(Math.hypot(spots.b.x - spots.a.x, spots.b.z - spots.a.z)).toBeCloseTo(HUG.gap)
  })

  it('devor orqali bo\'lmaydi, mebel ichiga kiritmaydi', () => {
    const wall = { x: 0, z: 0, w: 0.2, d: 10 }
    expect(hugSpots({ x: -0.5, z: 0 }, { x: 0.5, z: 0 }, [wall])).toBeNull()
    const beside = { x: 0.7, z: 0.45, w: 0.4, d: 0.4 }
    const spots = hugSpots({ x: 0, z: 0 }, { x: 1.4, z: 0 }, [beside])
    for (const s of spots ? [spots.a, spots.b] : []) {
      const dx = Math.max(0, Math.abs(s.x - beside.x) - 0.2)
      const dz = Math.max(0, Math.abs(s.z - beside.z) - 0.2)
      expect(Math.hypot(dx, dz)).toBeGreaterThan(MOVE.radius - 0.02)
    }
  })

  it('uzoq joyni qabul qilmaydi', () => {
    expect(parseSpot({ x: 9, z: 0, heading: 0 }, { x: 0, z: 0 })).toBeNull()
    expect(parseSpot({ x: 0.4, z: 0, heading: 0 }, { x: 0, z: 0 })).not.toBeNull()
  })
})
