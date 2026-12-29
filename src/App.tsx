import { GameCanvas } from './scene/GameCanvas'
import { Hud } from './ui/Hud'
import { TestPanel } from './ui/TestPanel'

export function App() {
  return (
    <main>
      <GameCanvas />
      <Hud />
      <TestPanel />
    </main>
  )
}
