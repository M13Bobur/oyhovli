import { expect, it } from 'vitest'
import { JOYSTICK } from '../config/game'
import { addLook, onInputReset, readMove, resetInput, setStick, stickFromOffset, takeLook } from './input'

it("10% o'lik zona, undan keyin silliq boshlanadi", () => {
  const r = JOYSTICK.radiusPx
  expect(stickFromOffset(r * 0.09, 0)).toEqual({ x: 0, y: 0 })
  expect(stickFromOffset(r * 0.12, 0).x).toBeLessThan(0.05)
  expect(stickFromOffset(r * 3, 0).x).toBe(1)
  expect(stickFromOffset(0, -r).y).toBe(1)
})

it('reset hamma kirishni nolga qaytaradi va joystikka xabar beradi', () => {
  let told = 0
  const off = onInputReset(() => told++)
  setStick({ x: 1, y: 0 })
  addLook(10, 10)
  resetInput()
  off()
  expect(readMove()).toEqual({ x: 0, y: 0 })
  expect(takeLook()).toMatchObject({ dx: 0, dy: 0, active: false })
  expect(told).toBe(1)
})
