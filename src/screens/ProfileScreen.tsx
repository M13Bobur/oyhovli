import { useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { NoToneMapping } from 'three'
import { CharacterView } from '../characters/CharacterView'
import { CHARACTER_IDS, DEFAULT_CHARACTER, getCharacter, type CharacterId } from '../characters/registry'
import type { AnimationState } from '../characters/types'
import { createProfile } from '../net/api'
import { refresh, signOut } from '../stores/session'
import { uz } from '../texts/uz'
import { ErrorText } from '../ui/ErrorText'
import { useTask } from '../ui/useTask'

export function ProfileScreen() {
  const [name, setName] = useState('')
  const [characterId, setCharacterId] = useState<CharacterId>(DEFAULT_CHARACTER)
  const animation = useRef<AnimationState>({ name: 'wave', speed: 0, vy: 0 })
  const { busy, error, run } = useTask()

  return (
    <div className="page">
      <form
        className="card wide-card"
        onSubmit={(e) => {
          e.preventDefault()
          void run(async () => {
            await createProfile(name.trim(), characterId)
            await refresh()
          })
        }}
      >
        <h1>{uz.profile.title}</h1>
        <div className="columns">
          <div className="stack">
            <div className="character-preview" aria-hidden="true">
              <Canvas dpr={[1, 2.5]} camera={{ position: [0, 1, 3.2], fov: 32 }} gl={{ toneMapping: NoToneMapping }} onCreated={({ camera }) => camera.lookAt(0, 0.72, 0)}>
                <hemisphereLight args={['#f3f8ff', '#e6dcc4', 2.35]} />
                <directionalLight position={[2, 4, 4]} intensity={1.9} color="#ffe6c4" />
                <CharacterView characterId={characterId} animation={animation} />
              </Canvas>
            </div>
          </div>
          <div className="stack">
            <label className="field">
              {uz.profile.name}
              {/* pattern: faqat bo'sh joydan iborat ism o'tmasin. */}
              <input name="name" autoComplete="given-name" required maxLength={24} pattern=".*\S.*" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <div className="stack" role="group" aria-label={uz.profile.character}>
              <div className="row">
                {CHARACTER_IDS.map((id) => (
                  <button key={id} type="button" aria-pressed={id === characterId} onClick={() => setCharacterId(id)}>
                    {uz.characters[getCharacter(id).nameKey]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <ErrorText error={error} />
        <button type="submit" className="main" disabled={busy}>{busy ? uz.common.wait : uz.profile.save}</button>
        <button type="button" className="link" onClick={() => run(signOut)}>{uz.common.signOut}</button>
      </form>
    </div>
  )
}
