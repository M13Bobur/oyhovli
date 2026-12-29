import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PlaneGeometry, type Group } from 'three'
import { CharacterView } from '../characters/CharacterView'
import type { AnimationName } from '../characters/types'
import { horizontalSpeed, stepMotion } from '../game/movement'
import { fadeFor } from '../game/orbit'
import { readMove } from '../input/input'
import { motion, orbit, usePlayer } from '../stores/player'
import { blobShadowMaterial } from '../world/geometry'
import { OBSTACLES } from '../world/layout'
import { applyFade } from './fade'

/** Bir martalik harakatlar davomiyligi, soniya. */
const ONE_SHOT: Partial<Record<AnimationName, number>> = { wave: 2.4, hug: 3 }
const shadowGeometry = new PlaneGeometry(0.85, 0.8).rotateX(-Math.PI / 2)

export function LocalPlayer() {
  const characterId = usePlayer((s) => s.characterId)
  const group = useRef<Group>(null)
  const body = useRef<Group>(null)
  const animation = useRef<AnimationName>('idle')
  const actionTime = useRef(0)
  const opacity = useRef(1)

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const input = readMove()
    stepMotion(motion, input, orbit.yaw, dt, OBSTACLES)

    const { action, play } = usePlayer.getState()
    const pushed = input.x !== 0 || input.y !== 0
    if (pushed && action !== 'idle') play('idle')
    const next = horizontalSpeed(motion) > 0.15 ? 'walk' : pushed ? 'idle' : action
    actionTime.current = next === animation.current ? actionTime.current + dt : 0
    animation.current = next
    if (next === action && actionTime.current > (ONE_SHOT[action] ?? Infinity)) play('idle')

    group.current?.position.set(motion.x, 0, motion.z)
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
      <mesh geometry={shadowGeometry} material={blobShadowMaterial} position-y={0.035} renderOrder={2} />
      <group ref={body} scale={1.15}>
        <CharacterView characterId={characterId} animation={animation} />
      </group>
    </group>
  )
}
