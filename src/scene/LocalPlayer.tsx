import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PlaneGeometry, type Group, type Mesh } from 'three'
import { CharacterView } from '../characters/CharacterView'
import { DEFAULT_CHARACTER } from '../characters/registry'
import type { AnimationName, AnimationState } from '../characters/types'
import { CHARACTER_SCALE, MOVE } from '../config/game'
import { horizontalSpeed, isGrounded, stepMotion } from '../game/movement'
import { fadeFor } from '../game/orbit'
import { glideTo, nearestSeat } from '../game/seat'
import { playerSnapshots } from '../game/snapshot'
import { readMove, takePress } from '../input/input'
import { motion, orbit, usePlayer, type Gesture } from '../stores/player'
import { useSession } from '../stores/session'
import { blobShadowMaterial } from '../world/geometry'
import { OBSTACLES, SEATS, type Seat } from '../world/layout'
import { applyFade } from './fade'

const GESTURE_SECONDS: Record<Gesture, number> = { wave: 2.4, hug: 3 }
const RUN_FROM = (MOVE.walkSpeed + MOVE.runSpeed) / 2
const STILL = { x: 0, y: 0 }
const shadowGeometry = new PlaneGeometry(0.95, 0.9).rotateX(-Math.PI / 2)

type Posture =
  | { kind: 'free' }
  /** `seat: null` — yerga o'tirgan. */
  | { kind: 'sit'; seat: Seat | null }
  | { kind: 'rise'; seat: Seat }

export function LocalPlayer() {
  const characterId = useSession((s) => s.me?.characterId ?? DEFAULT_CHARACTER)
  const group = useRef<Group>(null)
  const body = useRef<Group>(null)
  const shadow = useRef<Mesh>(null)
  const animation = useRef<AnimationState>({ name: 'idle', speed: 0, vy: 0 })
  const posture = useRef<Posture>({ kind: 'free' })
  const gestureTime = useRef(0)
  const opacity = useRef(1)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const { gesture, play, setSitting } = usePlayer.getState()
    const input = readMove()
    const jump = takePress('jump')
    const act = takePress('action')
    const pushed = input.x !== 0 || input.y !== 0

    const now = posture.current
    if (now.kind === 'free') {
      if (act && isGrounded(motion)) {
        posture.current = { kind: 'sit', seat: nearestSeat(motion, SEATS) }
        setSitting(true)
      } else {
        stepMotion(motion, input, orbit.yaw, dt, OBSTACLES, jump)
      }
    } else if (now.kind === 'sit') {
      if (pushed || jump || act) {
        posture.current = now.seat ? { kind: 'rise', seat: now.seat } : { kind: 'free' }
        setSitting(false)
      } else if (now.seat) {
        glideTo(motion, now.seat.x, now.seat.y, now.seat.z, now.seat.heading, dt)
      } else {
        stepMotion(motion, STILL, orbit.yaw, dt, OBSTACLES)
      }
    } else if (glideTo(motion, now.seat.exitX, 0, now.seat.exitZ, motion.heading, dt)) {
      posture.current = { kind: 'free' }
    }

    if (gesture) {
      gestureTime.current += dt
      const interrupted = pushed || jump || act || posture.current.kind !== 'free'
      if (interrupted || gestureTime.current > GESTURE_SECONDS[gesture]) play(null)
    } else {
      gestureTime.current = 0
    }

    const speed = horizontalSpeed(motion)
    let name: AnimationName = usePlayer.getState().gesture ?? 'idle'
    if (posture.current.kind === 'sit') name = 'sit'
    else if (posture.current.kind === 'free' && !isGrounded(motion)) name = 'jump'
    else if (speed > RUN_FROM) name = 'run'
    else if (speed > 0.15) name = 'walk'
    animation.current = { name, speed, vy: motion.vy }
    playerSnapshots.update(dt, { ...motion, speed, animation: name })

    group.current?.position.set(motion.x, 0, motion.z)
    shadow.current?.scale.setScalar(Math.max(0.5, 1 - motion.y * 0.55))
    if (body.current) {
      body.current.position.y = motion.y
      body.current.rotation.y = motion.heading
      const fade = fadeFor(orbit.distance)
      if (fade < 1 || opacity.current < 1) applyFade(body.current, fade)
      opacity.current = fade
    }
  })

  return (
    <group ref={group}>
      <mesh ref={shadow} geometry={shadowGeometry} material={blobShadowMaterial} position-y={0.035} renderOrder={2} />
      <group ref={body} scale={CHARACTER_SCALE}>
        <CharacterView characterId={characterId} animation={animation} />
      </group>
    </group>
  )
}
