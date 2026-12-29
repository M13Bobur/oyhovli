import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Mesh } from 'three'
import { DEFAULT_CHARACTER } from '../characters/registry'
import type { AnimationName, AnimationState } from '../characters/types'
import { CAMERA, MOVE } from '../config/game'
import { turnTowards } from '../game/angles'
import { horizontalSpeed, isGrounded, stepMotion } from '../game/movement'
import { fadeFor } from '../game/orbit'
import { glideTo, nearestSeat } from '../game/seat'
import { playerSnapshots } from '../game/snapshot'
import { readMove, takePress } from '../input/input'
import { runGardenAction } from '../stores/garden'
import { cancelHug, partnerPose, usePartner } from '../stores/partner'
import { motion, orbit, usePlayer } from '../stores/player'
import { useSession } from '../stores/session'
import { floorAt, OBSTACLES, SEATS, type Seat } from '../world/layout'
import { Avatar, placeAvatar } from './Avatar'
import { applyFade } from './fade'

const RUN_FROM = (MOVE.walkSpeed + MOVE.runSpeed) / 2
const STILL = { x: 0, y: 0 }

type Posture =
  | { kind: 'free' }
  /** `seat: null` — yerga o'tirgan. */
  | { kind: 'sit'; seat: Seat | null }
  | { kind: 'rise'; seat: Seat }
  | { kind: 'hug' }

export function LocalPlayer() {
  const characterId = useSession((s) => s.me?.characterId ?? DEFAULT_CHARACTER)
  const group = useRef<Group>(null)
  const body = useRef<Group>(null)
  const shadow = useRef<Mesh>(null)
  const animation = useRef<AnimationState>({ name: 'idle', speed: 0, vy: 0 })
  const posture = useRef<Posture>({ kind: 'free' })
  const opacity = useRef(1)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const { setSitting } = usePlayer.getState()
    const input = readMove()
    const jump = takePress('jump')
    const act = takePress('action')
    const pushed = input.x !== 0 || input.y !== 0

    const { hug } = usePartner.getState()
    if (hug.phase === 'hugging' && posture.current.kind === 'free') posture.current = { kind: 'hug' }

    const now = posture.current
    if (now.kind === 'free') {
      if (act && isGrounded(motion) && !runGardenAction()) {
        posture.current = { kind: 'sit', seat: nearestSeat(motion, SEATS, partnerPose.sitter) }
        setSitting(true)
      } else {
        stepMotion(motion, input, orbit.yaw, dt, OBSTACLES, jump, partnerPose.solid && Math.abs(partnerPose.y - motion.y) < MOVE.height ? partnerPose : null)
      }
    } else if (now.kind === 'sit') {
      if (pushed || jump || act) {
        posture.current = now.seat ? { kind: 'rise', seat: now.seat } : { kind: 'free' }
        setSitting(false)
      } else if (now.seat) {
        const settled = glideTo(motion, now.seat.x, now.seat.y, now.seat.z, now.seat.heading, dt)
        // Karavotning bosh tomoni devor: kamera oyoq tomonga o'tadi, keyin uni foydalanuvchi buradi.
        if (now.seat.lying && !settled) {
          orbit.yaw = turnTowards(orbit.yaw, now.seat.heading, CAMERA.lyingTurn * dt)
          orbit.pitch += (CAMERA.lyingPitch - orbit.pitch) * (1 - Math.exp(-CAMERA.lyingTurn * dt))
        }
      } else {
        stepMotion(motion, STILL, orbit.yaw, dt, OBSTACLES)
      }
    } else if (now.kind === 'hug') {
      if (hug.phase !== 'hugging') posture.current = { kind: 'free' }
      else if (pushed || jump || act) cancelHug()
      else glideTo(motion, hug.spot.x, floorAt(hug.spot.x, hug.spot.z, motion.y), hug.spot.z, hug.spot.heading, dt)
    } else if (glideTo(motion, now.seat.exitX, now.seat.floor, now.seat.exitZ, motion.heading, dt)) {
      posture.current = { kind: 'free' }
    }

    const speed = horizontalSpeed(motion)
    let name: AnimationName = 'idle'
    if (posture.current.kind === 'sit') name = posture.current.seat?.lying ? 'lie' : 'sit'
    else if (posture.current.kind === 'hug') name = 'hug'
    else if (posture.current.kind === 'free' && !isGrounded(motion)) name = 'jump'
    else if (speed > RUN_FROM) name = 'run'
    else if (speed > 0.15) name = 'walk'
    animation.current = { name, speed, vy: motion.vy }
    playerSnapshots.update(dt, { ...motion, speed, animation: name })

    placeAvatar({ group, body, shadow }, motion)
    if (body.current) {
      const fade = fadeFor(orbit.distance)
      if (fade < 1 || opacity.current < 1) applyFade(body.current, fade)
      opacity.current = fade
    }
  })

  return <Avatar characterId={characterId} animation={animation} group={group} body={body} shadow={shadow} />
}
