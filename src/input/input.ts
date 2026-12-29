import { JOYSTICK, MOVE } from '../config/game'
import type { MoveInput } from '../game/movement'
import type { LookInput } from '../game/orbit'

/** Joystik, klaviatura va sichqoncha shu yerga yozadi, sahna har kadrda o'qiydi. */
const stick: MoveInput = { x: 0, y: 0 }
const keys = new Set<string>()
const look: LookInput = { dx: 0, dy: 0, zoom: 1, active: false }
const presses = { jump: false, action: false }
const resetListeners = new Set<() => void>()

const KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight']

/** Barmoq siljishini (piksel) o'lik zonali 0..1 kirishga aylantiradi. Ekranda Y pastga, natijada oldinga. */
export function stickFromOffset(dx: number, dy: number): MoveInput {
  const length = Math.hypot(dx, dy)
  const push = Math.min(1, length / JOYSTICK.radiusPx)
  if (push <= JOYSTICK.deadZone) return { x: 0, y: 0 }
  const strength = (push - JOYSTICK.deadZone) / (1 - JOYSTICK.deadZone)
  return { x: (dx / length) * strength, y: (-dy / length) * strength }
}

export function setStick(value: MoveInput): void {
  stick.x = value.x
  stick.y = value.y
}

export function readMove(): MoveInput {
  if (stick.x !== 0 || stick.y !== 0) return stick
  const x = Number(keys.has('KeyD')) - Number(keys.has('KeyA'))
  const y = Number(keys.has('KeyW')) - Number(keys.has('KeyS'))
  if (x === 0 && y === 0) return { x: 0, y: 0 }
  const push = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : MOVE.walkPush
  const length = Math.hypot(x, y)
  return { x: (x / length) * push, y: (y / length) * push }
}

export function addLook(dx: number, dy: number): void {
  look.dx += dx
  look.dy += dy
}

export function addZoom(factor: number): void {
  look.zoom *= factor
}

export function setLookActive(active: boolean): void {
  look.active = active
}

/** Boshqaruvga tegib turibdimi yoki hali o'qilmagan kirish bormi. */
export const inputBusy = (): boolean =>
  stick.x !== 0 || stick.y !== 0 || keys.size > 0 || look.active || look.dx !== 0 || look.dy !== 0 || look.zoom !== 1 ||
  presses.jump || presses.action

export type Press = keyof typeof presses

export function press(name: Press): void {
  presses[name] = true
}

/** Bosilgan bo'lsa bir marta `true` qaytaradi. */
export function takePress(name: Press): boolean {
  const pressed = presses[name]
  presses[name] = false
  return pressed
}

/** Yig'ilgan kamera harakatini oladi va hisobni noldan boshlaydi. */
export function takeLook(): LookInput {
  const taken = { ...look }
  look.dx = look.dy = 0
  look.zoom = 1
  return taken
}

export function resetInput(): void {
  setStick({ x: 0, y: 0 })
  keys.clear()
  takeLook()
  look.active = false
  presses.jump = presses.action = false
  resetListeners.forEach((listener) => listener())
}

/** Ekrandagi boshqaruvlar o'z barmoqlarini ham unutishi uchun. */
export function onInputReset(listener: () => void): () => void {
  resetListeners.add(listener)
  return () => resetListeners.delete(listener)
}

/** Klaviatura, oynadan chiqish va brauzer imo-ishoralarini ulaydi. */
export function attachInput(): () => void {
  const controller = new AbortController()
  const { signal } = controller
  const isControl = (target: EventTarget | null) => 
    target instanceof HTMLInputElement || (target instanceof Element && target.closest('dialog') !== null)
  const block = (event: Event) => {
    if (!isControl(event.target)) event.preventDefault()
  }

  window.addEventListener('keydown', (e) => {
    if (isControl(e.target)) return
    if (e.code === 'Space') {
      // Aks holda bo'sh joy tugmasi fokusdagi tugmani ham bosib yuboradi.
      e.preventDefault()
      if (!e.repeat) press('jump')
      return
    }
    if (e.code === 'KeyE' && !e.repeat) press('action')
    if (e.ctrlKey || e.metaKey || e.altKey || !KEYS.includes(e.code)) return
    keys.add(e.code)
  }, { signal })
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && !isControl(e.target)) e.preventDefault()
    keys.delete(e.code)
  }, { signal })
  window.addEventListener('blur', resetInput, { signal })
  window.addEventListener('pagehide', resetInput, { signal })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) resetInput()
  }, { signal })

  // iOS Safari viewport'dagi zoom taqiqini hisobga olmaydi.
  for (const type of ['gesturestart', 'gesturechange', 'touchmove', 'dblclick', 'contextmenu', 'selectstart']) {
    document.addEventListener(type, block, { signal, passive: false })
  }

  return () => {
    controller.abort()
    resetInput()
  }
}
