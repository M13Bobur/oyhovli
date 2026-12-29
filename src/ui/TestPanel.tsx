import { CHARACTER_IDS, getCharacter } from '../characters/registry'
import { ANIMATION_NAMES } from '../characters/types'
import { usePlayer } from '../stores/player'
import { uz } from '../texts/uz'

/** Vaqtinchalik, 1-bosqich uchun. Personaj tanlash 2-bosqichda ro'yxatdan o'tishga ko'chadi. */
export function TestPanel() {
  const { characterId, action, setCharacter, play } = usePlayer()
  return (
    <section className="panel" aria-label={uz.testPanel.label}>
      <div className="row" role="group" aria-label={uz.testPanel.character}>
        {CHARACTER_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={id === characterId} onClick={() => setCharacter(id)}>
            {uz.characters[getCharacter(id).nameKey]}
          </button>
        ))}
      </div>
      <div className="row" role="group" aria-label={uz.testPanel.animation}>
        {ANIMATION_NAMES.map((name) => (
          <button key={name} type="button" aria-pressed={name === action} onClick={() => play(name)}>
            {uz.animations[name]}
          </button>
        ))}
      </div>
    </section>
  )
}
