import { BODY, MOVE } from '../config/game'
import { floorAt } from '../world/layout'
import { clamp, turnTowards } from './angles'
import { keepApart, pushOut, type Obstacle } from './collision'

export interface Motion {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  /** Y o'qi atrofidagi burchak; 0 — +Z tomonga qaragan. */
  heading: number
}

/** Kamera burchagiga nisbatan kirish. x — o'ngga, y — oldinga, uzunligi 0..1. */
export interface MoveInput {
  x: number
  y: number
}

/** Joystik surilishini tezlikka aylantiradi: oz surilsa yurish, oxirigacha surilsa yugurish. */
export function speedFor(push: number): number {
  if (push <= 0) return 0
  if (push <= MOVE.walkPush) return MOVE.walkSpeed * Math.max(0.35, push / MOVE.walkPush)
  const t = clamp((push - MOVE.walkPush) / (0.95 - MOVE.walkPush), 0, 1)
  return MOVE.walkSpeed + (MOVE.runSpeed - MOVE.walkSpeed) * t
}

export const isGrounded = (m: Motion): boolean => m.vy === 0 && m.y === floorAt(m.x, m.z, m.y)

export const horizontalSpeed = (m: Motion): number => Math.hypot(m.vx, m.vz)

export function stepMotion(
  m: Motion,
  input: MoveInput,
  cameraYaw: number,
  dt: number,
  colliders: readonly Obstacle[],
  jump = false,
  /** Sherik turgan joy: to'siq bo'lmasa `null`. */
  other: { x: number; z: number } | null = null,
): void {
  if (jump && isGrounded(m)) m.vy = MOVE.jumpSpeed
  const push = Math.min(1, Math.hypot(input.x, input.y))
  const speed = speedFor(push)
  let targetX = 0
  let targetZ = 0
  if (speed > 0) {
    const sin = Math.sin(cameraYaw)
    const cos = Math.cos(cameraYaw)
    targetX = ((cos * input.x - sin * input.y) / push) * speed
    targetZ = ((-sin * input.x - cos * input.y) / push) * speed
  }
  let grounded = isGrounded(m)
  const grip = grounded ? 1 : MOVE.airControl
  const rate = (speed > 0 ? MOVE.acceleration : MOVE.deceleration) * grip

  // Tezlik formulasi aniq integrallanadi, natija FPS'ga bog'liq emas.
  const steps = Math.max(1, Math.ceil(dt / MOVE.maxStep - 1e-6))
  const h = dt / steps
  const keep = Math.exp(-rate * h)
  const travel = (1 - keep) / rate
  for (let i = 0; i < steps; i++) {
    const { x, z } = m
    m.x += targetX * h + (m.vx - targetX) * travel
    m.z += targetZ * h + (m.vz - targetZ) * travel
    m.vx = targetX + (m.vx - targetX) * keep
    m.vz = targetZ + (m.vz - targetZ) * keep
    if (other) {
      const inside = Math.hypot(x - other.x, z - other.z) < BODY.gap
      keepApart(
        m, { x, z }, other,
        speed > 0 ? BODY.gap : BODY.yieldGap,
        (inside ? BODY.separateSpeed : BODY.yieldSpeed) * h,
        m.heading,
      )
    }
    if (!pushOut(m, MOVE.radius, colliders)) {
      m.x = x
      m.z = z
      m.vx = m.vz = 0
    }

    const floor = floorAt(m.x, m.z, m.y)
    // Zinadan tushayotganda havoga ko'tarilib qolmaydi: oyoq pol bilan birga pastlaydi.
    if (grounded && m.y - floor < 0.3) m.y = floor
    else {
      grounded = false
      m.y += m.vy * h - (MOVE.gravity * h * h) / 2
      m.vy -= MOVE.gravity * h
      if (m.y <= floor) {
        m.y = floor
        m.vy = 0
        grounded = true
      }
    }
  }
  if (speed === 0 && isGrounded(m) && horizontalSpeed(m) < 0.02) m.vx = m.vz = 0
  if (speed > 0) m.heading = turnTowards(m.heading, Math.atan2(targetX, targetZ), MOVE.turnSharpness * grip * dt)
}
