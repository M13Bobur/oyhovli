import type { RefObject } from 'react'
import { PlaneGeometry, type Group, type Mesh } from 'three'
import { CharacterView } from '../characters/CharacterView'
import type { AnimationState } from '../characters/types'
import { CHARACTER_SCALE } from '../config/game'
import { blobShadowMaterial } from '../world/geometry'

const shadowGeometry = new PlaneGeometry(0.95, 0.9).rotateX(-Math.PI / 2)

export interface AvatarRefs {
  group: RefObject<Group | null>
  body: RefObject<Group | null>
  shadow: RefObject<Mesh | null>
}

/** Personaj va yerdagi soyasi. Joyini har kadrda `placeAvatar` qo'yadi. */
export function Avatar({ characterId, animation, group, body, shadow }: AvatarRefs & {
  characterId: string
  animation: RefObject<AnimationState>
}) {
  return (
    <group ref={group}>
      <mesh ref={shadow} geometry={shadowGeometry} material={blobShadowMaterial} position-y={0.035} renderOrder={2} />
      <group ref={body} scale={CHARACTER_SCALE}>
        <CharacterView characterId={characterId} animation={animation} />
      </group>
    </group>
  )
}

export function placeAvatar({ group, body, shadow }: AvatarRefs, at: { x: number; y: number; z: number; heading: number }): void {
  group.current?.position.set(at.x, 0, at.z)
  shadow.current?.scale.setScalar(Math.max(0.5, 1 - at.y * 0.55))
  if (!body.current) return
  body.current.position.y = at.y
  body.current.rotation.y = at.heading
}
