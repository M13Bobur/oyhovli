import { useEffect, useState } from 'react'
import { CHARACTER_IDS, getCharacter } from '../characters/registry'
import { ANIMATION_NAMES } from '../characters/types'
import { usePlayer } from '../stores/player'
import { SENSITIVITY, useSettings } from '../stores/settings'
import { uz } from '../texts/uz'

function Fps() {
  const [fps, setFps] = useState(0)
  useEffect(() => {
    let frames = 0
    let since = performance.now()
    let request = requestAnimationFrame(function count(now) {
      frames++
      if (now - since >= 500) {
        setFps(Math.round((frames * 1000) / (now - since)))
        frames = 0
        since = now
      }
      request = requestAnimationFrame(count)
    })
    return () => cancelAnimationFrame(request)
  }, [])
  return <output className="fps">{fps} {uz.testPanel.fps}</output>
}

/** Vaqtinchalik, 1-bosqich uchun. Personaj tanlash 2-bosqichda ro'yxatdan o'tishga ko'chadi. */
export function TestPanel() {
  const [open, setOpen] = useState(false)
  const { characterId, action, setCharacter, play } = usePlayer()
  const { sensitivity, setSensitivity } = useSettings()
  return (
    <section className="panel" aria-label={uz.testPanel.label}>
      <div className="row">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? uz.testPanel.close : uz.testPanel.open}
        </button>
        <Fps />
      </div>
      {open && (
        <>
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
          <label className="slider">
            {uz.settings.sensitivity}
            <input
              type="range"
              min={SENSITIVITY.min}
              max={SENSITIVITY.max}
              step={SENSITIVITY.step}
              value={sensitivity}
              onChange={(e) => setSensitivity(e.target.valueAsNumber)}
            />
            <span>{sensitivity.toFixed(1)}</span>
          </label>
        </>
      )}
    </section>
  )
}
