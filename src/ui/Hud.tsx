import { usePlayer } from '../stores/player'
import { uz } from '../texts/uz'

export function Hud() {
  const hasWalked = usePlayer((s) => s.hasWalked)
  return (
    <header className="hud">
      <h1>{uz.appName}</h1>
      {!hasWalked && <p>{uz.walkHint}</p>}
    </header>
  )
}
