import type { ReactNode } from 'react'
import { press, type Press } from '../input/input'
import { gardenAction, useGarden } from '../stores/garden'
import { askHug, usePartner } from '../stores/partner'
import { usePlayer } from '../stores/player'
import { uz } from '../texts/uz'
import { BasketIcon, DropIcon, HugIcon, JumpIcon, SitIcon, SproutIcon, StandIcon } from './icons'

function PressButton({ name, label, children }: { name: Press; label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      className={`round ${name}`}
      // Barmoq tushishi bilan ishlaydi; `click` boshqa barmoq ekranda turganda kechikadi yoki kelmaydi.
      onPointerDown={() => press(name)}
      // Klaviaturadan (Enter) bosilganda faqat click keladi.
      onClick={(e) => e.detail === 0 && press(name)}
    >
      {children}
      <span>{label}</span>
    </button>
  )
}

const ACTION_ICONS = { sit: SitIcon, stand: StandIcon, plant: SproutIcon, water: DropIcon, harvest: BasketIcon }

export function ActionButtons() {
  const sitting = usePlayer((s) => s.sitting)
  const garden = useGarden(gardenAction)
  const action = sitting ? 'stand' : garden ?? 'sit'
  const ActionIcon = ACTION_ICONS[action]
  const canAsk = usePartner((s) => s.near && s.hug.phase === 'none')
  return (
    <div className="actions">
      {canAsk && !sitting && (
        <button type="button" className="round hug" onClick={askHug}>
          <HugIcon />
          <span>{uz.actions.hug}</span>
        </button>
      )}
      <PressButton name="action" label={uz.actions[action]}>
        <ActionIcon />
      </PressButton>
      <PressButton name="jump" label={uz.actions.jump}>
        <JumpIcon />
      </PressButton>
    </div>
  )
}
