import { useEffect } from 'react'
import { attachInput } from './input/input'
import { GameCanvas } from './scene/GameCanvas'
import { ActionButtons } from './ui/ActionButtons'
import { Joystick } from './ui/Joystick'
import { LookArea } from './ui/LookArea'
import { TestPanel } from './ui/TestPanel'
import { TopButtons } from './ui/TopButtons'

export function App() {
  useEffect(() => attachInput(), [])
  return (
    <main>
      <GameCanvas />
      <LookArea>
        <Joystick />
      </LookArea>
      <TestPanel />
      <TopButtons />
      <ActionButtons />
    </main>
  )
}
