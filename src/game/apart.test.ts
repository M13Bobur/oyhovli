import { describe, expect, it } from 'vitest'
import { BODY, MOVE } from '../config/game'
import { OBSTACLES, SEATS } from '../world/layout'
import { horizontalSpeed, stepMotion, type Motion } from './movement'
import { nearestSeat, seatPlace, takenSpot } from './seat'

const at = (x: number, z: number, heading = 0): Motion => ({ x, y: 0, z, vx: 0, vy: 0, vz: 0, heading })
const away = { x: 0, y: 1 }
const back = { x: 0, y: -1 }
const still = { x: 0, y: 0 }
const apart = (a: Motion, b: Motion) => Math.hypot(a.x - b.x, a.z - b.z)

/** Har biri ikkinchisini `delay` kadr kechikib ko'radi, xuddi tarmoqdagidek. */
function together(a: Motion, b: Motion, inputA: typeof still, inputB: typeof still, seconds: number, delay = 21) {
  const pastA = [{ ...a }]
  const pastB = [{ ...b }]
  const seen = (past: Motion[]) => past[Math.max(0, past.length - 1 - delay)]!
  for (let i = 0; i < seconds * 60; i++) {
    const [seenA, seenB] = [seen(pastA), seen(pastB)]
    stepMotion(a, inputA, 0, 1 / 60, OBSTACLES, false, seenB)
    stepMotion(b, inputB, 0, 1 / 60, OBSTACLES, false, seenA)
    pastA.push({ ...a })
    pastB.push({ ...b })
  }
}

describe('personajlar bir-birining ichidan o\'tmaydi', () => {
  it('yugurib kelsa ham to\'xtaydi, sekin kadrda ham', () => {
    for (const fps of [10, 30, 60]) {
      const m = at(0, 8)
      for (let i = 0; i < 3 * fps; i++) {
        stepMotion(m, away, 0, 1 / fps, [], false, { x: 0, z: 4 })
        expect(Math.hypot(m.x, m.z - 4)).toBeGreaterThanOrEqual(BODY.gap - 1e-6)
      }
      expect(m.z).toBeGreaterThan(4)
      expect(horizontalSpeed(m)).toBeLessThan(0.1)
    }
  })

  it('yonboshidan tegsa, aylanib o\'tadi', () => {
    const m = at(0.3, 8)
    for (let i = 0; i < 180; i++) stepMotion(m, away, 0, 1 / 60, [], false, { x: 0, z: 4 })
    expect(m.z).toBeLessThan(3)
  })

  it('kechikish bilan bir-biriga yugursa ham o\'rin almashmaydi va ajraladi', () => {
    const a = at(0, 9)
    const b = at(0, 4)
    together(a, b, away, back, 3)
    expect(a.z).toBeGreaterThan(b.z)
    together(a, b, still, still, 2)
    expect(apart(a, b)).toBeGreaterThanOrEqual(BODY.gap - 0.01)
    // Joyida turgach qimirlamaydi: tarmoqqa bekorga xabar ketmaydi.
    const settled = { ...a }
    together(a, b, still, still, 1)
    expect(a).toEqual(settled)
  })

  it('ustma-ust tushib qolsa, sakramasdan ajraladi', () => {
    const a = at(0, 6)
    let last = a.z
    for (let i = 0; i < 60; i++) {
      stepMotion(a, still, 0, 1 / 60, [], false, { x: 0, z: 6 })
      expect(Math.abs(a.z - last)).toBeLessThan(BODY.separateSpeed / 60 + 1e-6)
      last = a.z
    }
    expect(Math.abs(a.z - 6)).toBeGreaterThanOrEqual(BODY.gap - 1e-6)
  })

  it('eshikda turgan sherik qamab qo\'ymaydi', () => {
    // Ozgina qiya kelsa, yonidan o'tib ketadi.
    for (const x of [0.02, 0.2, -0.5]) {
      const a = at(x, 2)
      const b = at(0, 0)
      together(a, b, away, still, 4)
      expect(a.z).toBeLessThan(-2)
    }
    // Aynan markazdan itarsa, u sekin suriladi.
    const a = at(0, 2)
    const b = at(0, 0)
    together(a, b, away, still, 8)
    expect(b.z).toBeLessThan(-0.6)
    expect(apart(a, b)).toBeGreaterThanOrEqual(BODY.gap - 0.01)
  })

  it('band o\'rindiqqa o\'tirmaydi, yonidagisi bo\'sh qoladi', () => {
    for (const seat of SEATS) {
      const m = { ...at(seat.exitX, seat.exitZ), y: seat.floor }
      expect(nearestSeat(m, SEATS)).toBe(seat)
      expect(nearestSeat(m, SEATS, seat)).not.toBe(seat)
    }
    // Skameyka va divanda ikkinchi joy qoladi.
    for (const i of [0, 1, 2, 3]) {
      const seat = SEATS[i]!
      expect(nearestSeat(at(seat.exitX, seat.exitZ), SEATS, seat)).toBe(SEATS[i ^ 1])
    }
  })

  it('devor bilan sherik orasida devordan o\'tib ketmaydi', () => {
    const wall = { x: 0, z: 0, w: 6, d: 0.2 }
    const m = at(0, 0.5)
    for (let i = 0; i < 120; i++) stepMotion(m, still, 0, 1 / 60, [wall], false, { x: 0, z: 0.8 })
    expect(m.z).toBeGreaterThanOrEqual(0.1 + MOVE.radius - 1e-6)
  })

  it('divanda yolg\'iz yotadi, sherik kelsa ikkalasi o\'tiradi', () => {
    const [left, right] = SEATS as [(typeof SEATS)[number], (typeof SEATS)[number]]
    const alone = seatPlace(left, SEATS, null)
    expect(alone.lying).toBe(true)
    // Yotgan odam boshi turgan o'rindiqni band qiladi, ikkinchisi bo'sh qoladi.
    const taken = takenSpot(alone, true, SEATS)
    expect(taken).toBe(left)
    expect(nearestSeat(at(right.exitX, right.exitZ), SEATS, taken)).toBe(right)
    expect(seatPlace(right, SEATS, taken)).toMatchObject({ lying: false, x: right.x, z: right.z })
    expect(seatPlace(left, SEATS, right).lying).toBe(false)
    // Boshqa joyda o'tirgan sherik xalaqit bermaydi, skameykada yotilmaydi.
    expect(seatPlace(left, SEATS, SEATS[4]!).lying).toBe(true)
    expect(seatPlace(SEATS[2]!, SEATS, null).lying).toBe(false)
  })
})
