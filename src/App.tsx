import { useEffect } from 'react'
import { attachInput } from './input/input'
import { GameCanvas } from './scene/GameCanvas'
import { Joystick } from './ui/Joystick'
import { LookArea } from './ui/LookArea'
import { TestPanel } from './ui/TestPanel'

export function App() {
  useEffect(() => attachInput(), [])
  return (
    <main>
      <GameCanvas />
      <LookArea>
        <Joystick />
      </LookArea>
      <TestPanel />
    </main>
  )
}
