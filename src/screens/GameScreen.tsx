import { useEffect } from 'react'
import { attachInput } from '../input/input'
import { GameCanvas } from '../scene/GameCanvas'
import { ActionButtons } from '../ui/ActionButtons'
import { Fps, FPS_VISIBLE } from '../ui/Fps'
import { Joystick } from '../ui/Joystick'
import { LookArea } from '../ui/LookArea'
import { TopButtons } from '../ui/TopButtons'

export function GameScreen() {
  useEffect(() => attachInput(), [])
  return (
    <>
      <GameCanvas />
      <LookArea>
        <Joystick />
      </LookArea>
      {FPS_VISIBLE && <Fps />}
      <TopButtons />
      <ActionButtons />
    </>
  )
}
