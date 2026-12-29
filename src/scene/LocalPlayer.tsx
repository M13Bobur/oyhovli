import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PlaneGeometry, type Group } from 'three'
import { CharacterView } from '../characters/CharacterView'
import type { AnimationName } from '../characters/types'
import { GAME } from '../config/game'
import { advance, turnTowards } from '../game/movement'
import { mover, usePlayer } from '../stores/player'
import { blobShadowMaterial } from '../world/geometry'

/** Bir martalik harakatlar davomiyligi, soniya. */
const ONE_SHOT: Partial<Record<AnimationName, number>> = { wave: 2.4, hug: 3 }
const shadowGeometry = new PlaneGeometry(0.85, 0.8).rotateX(-Math.PI / 2)

export function LocalPlayer() {
  const characterId = usePlayer((s) => s.characterId)
  const group = useRef<Group>(null)
  const animation = useRef<AnimationName>('idle')
  const actionTime = useRef(0)

  useFrame((_, delta) => {
    const { action, target, arrive, play } = usePlayer.getState()
    const dt = Math.min(delta, 0.1)
    const walking = advance(mover, GAME.walkSpeed, GAME.turnSharpness, dt)
    if (!walking && target) arrive()

    if (!walking && action !== 'idle') mover.heading = turnTowards(mover.heading, GAME.cameraYaw, 8 * dt)

    const next = walking ? 'walk' : action
    actionTime.current = next === animation.current ? actionTime.current + dt : 0
    animation.current = next
    if (!walking && actionTime.current > (ONE_SHOT[action] ?? Infinity)) play('idle')

    group.current?.position.set(mover.x, 0, mover.z)
    if (group.current) group.current.rotation.y = mover.heading
  })

  return (
    <group ref={group}>
      <mesh geometry={shadowGeometry} material={blobShadowMaterial} position-y={0.035} renderOrder={2} />
      <group scale={1.15}>
        <CharacterView characterId={characterId} animation={animation} />
      </group>
    </group>
  )
}
