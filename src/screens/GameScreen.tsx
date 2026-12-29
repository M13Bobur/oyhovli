import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { attachInput } from '../input/input'
import { GameCanvas } from '../scene/GameCanvas'
import { openGarden } from '../stores/garden'
import { openLetters } from '../stores/letters'
import { joinHouse } from '../stores/partner'
import { placeAtDoor } from '../stores/player'
import { useSession } from '../stores/session'
import { ActionButtons } from '../ui/ActionButtons'
import { DayCount } from '../ui/DayCount'
import { FlowerPicker } from '../ui/FlowerPicker'
import { Fps, FPS_VISIBLE } from '../ui/Fps'
import { GardenHint } from '../ui/GardenHint'
import { HugPrompt } from '../ui/HugPrompt'
import { Joystick } from '../ui/Joystick'
import { LookArea } from '../ui/LookArea'
import { PartnerStatus } from '../ui/PartnerStatus'
import { TopButtons } from '../ui/TopButtons'

export function GameScreen() {
  const [coupleId, meId, partnerId] = useSession(useShallow((s) => [s.couple?.id, s.me?.id, s.partner?.id]))
  useEffect(() => attachInput(), [])
  useEffect(() => {
    if (!coupleId || !meId || !partnerId) return
    placeAtDoor(meId < partnerId ? -1 : 1)
    const closers = [openGarden(), openLetters(), joinHouse(coupleId, meId, partnerId)]
    return () => closers.forEach((close) => close())
  }, [coupleId, meId, partnerId])
  return (
    <>
      <GameCanvas />
      <LookArea>
        <Joystick />
      </LookArea>
      <div className="top-left">
        <PartnerStatus />
        <DayCount />
        {FPS_VISIBLE && <Fps />}
      </div>
      <TopButtons />
      <HugPrompt />
      <GardenHint />
      <ActionButtons />
      <FlowerPicker />
    </>
  )
}
