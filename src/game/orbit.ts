import { CAMERA } from '../config/game'
import type { Blocker } from '../world/layout'
import { angleDelta, clamp } from './angles'
import { castSphere, type Vec3 } from './collision'

export interface Orbit {
  /** Personajdan kameraga yo'nalish: 0 — kamera +Z tomonda. */
  yaw: number
  pitch: number
  /** Foydalanuvchi tanlagan masofa va hozirgi haqiqiy masofa. */
  zoom: number
  distance: number
  focus: Vec3
  idleTime: number
}

export interface LookInput {
  dx: number
  dy: number
  /** Masofaga ko'paytiriladigan son: 1 — o'zgarishsiz. */
  zoom: number
  active: boolean
}

interface Subject {
  x: number
  y: number
  z: number
  heading: number
  speed: number
  indoors: boolean
  /** Qarash nuqtasining eng katta balandligi, qiya tom tagida. */
  ceiling?: number
}

export function createOrbit(start: { x: number; z: number; heading: number }): Orbit {
  return {
    yaw: start.heading + Math.PI,
    pitch: CAMERA.startPitch,
    zoom: CAMERA.startDistance,
    distance: CAMERA.startDistance,
    focus: { x: start.x, y: CAMERA.focusHeight, z: start.z },
    idleTime: 0,
  }
}

const smooth = (from: number, to: number, amount: number) => to + (from - to) * Math.exp(-amount)

/** Personajga yaqin kamerada uning ko'rinishi: 1 — to'liq, 0 — ko'rinmaydi. */
export const fadeFor = (distance: number): number =>
  clamp((distance - CAMERA.fadeEnd) / (CAMERA.fadeStart - CAMERA.fadeEnd), 0, 1)

export function stepOrbit(
  o: Orbit,
  look: LookInput,
  sensitivity: number,
  subject: Subject,
  dt: number,
  blockers: readonly Blocker[],
): Vec3 {
  const scale = CAMERA.radiansPerPixel * sensitivity
  o.yaw -= look.dx * scale
  o.pitch = clamp(o.pitch + look.dy * scale, CAMERA.minPitch, CAMERA.maxPitch)
  o.zoom = clamp(o.zoom * look.zoom, CAMERA.minDistance, CAMERA.maxDistance)

  o.idleTime = look.active ? 0 : o.idleTime + dt
  if (o.idleTime > CAMERA.driftDelay && subject.speed > CAMERA.driftMinSpeed) {
    // Kameraga qarab yugurganda (farq ≈ π) deyarli burilmaydi, birdan aylanib ketmaydi.
    const behind = subject.heading + Math.PI
    const diff = angleDelta(o.yaw, behind)
    const left = 2 * Math.atan(Math.tan(diff / 2) * Math.exp(-CAMERA.driftRate * dt))
    o.yaw += diff - left
  }

  // Qarash nuqtasi biroz ortda qoladi, lekin devorning narigi tomonida qolib ketmaydi.
  const anchor = { x: subject.x, y: Math.min(subject.y + CAMERA.focusHeight, subject.ceiling ?? Infinity), z: subject.z }
  const follow = CAMERA.followSharpness * dt
  const lag = {
    x: smooth(o.focus.x, anchor.x, follow) - anchor.x,
    y: smooth(o.focus.y, anchor.y, follow) - anchor.y,
    z: smooth(o.focus.z, anchor.z, follow) - anchor.z,
  }
  const lagLength = Math.hypot(lag.x, lag.y, lag.z)
  let kept = 0
  if (lagLength > 1e-5) {
    const dir = { x: lag.x / lagLength, y: lag.y / lagLength, z: lag.z / lagLength }
    kept = castSphere(anchor, dir, lagLength, CAMERA.radius, blockers) / lagLength
  }
  o.focus.x = anchor.x + lag.x * kept
  o.focus.y = anchor.y + lag.y * kept
  o.focus.z = anchor.z + lag.z * kept

  const dir = {
    x: Math.sin(o.yaw) * Math.cos(o.pitch),
    y: Math.sin(o.pitch),
    z: Math.cos(o.yaw) * Math.cos(o.pitch),
  }
  const wanted = o.zoom * (subject.indoors ? CAMERA.indoorScale : 1)
  let limit = castSphere(o.focus, dir, CAMERA.maxDistance, CAMERA.radius, blockers)
  if (dir.y < 0) limit = Math.min(limit, (o.focus.y - CAMERA.minHeight) / -dir.y)
  // To'siqda darhol yaqinlashadi, bo'shaganda sekin uzoqlashadi.
  o.distance = Math.min(smooth(o.distance, wanted, CAMERA.easeOutSharpness * dt), limit)

  return {
    x: o.focus.x + dir.x * o.distance,
    y: o.focus.y + dir.y * o.distance,
    z: o.focus.z + dir.z * o.distance,
  }
}
