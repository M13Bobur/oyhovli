import { Suspense } from 'react'
import { getCharacter } from './registry'
import type { CharacterModelProps } from './types'

export function CharacterView({ characterId, animation }: CharacterModelProps & { characterId: string }) {
  const { Model } = getCharacter(characterId)
  return (
    <Suspense fallback={null}>
      <Model animation={animation} />
    </Suspense>
  )
}
