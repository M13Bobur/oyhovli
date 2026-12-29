import type { ReactNode } from 'react'
import { press, type Press } from '../input/input'
import { askHug, usePartner } from '../stores/partner'
import { usePlayer } from '../stores/player'
import { uz } from '../texts/uz'
import { HugIcon, JumpIcon, SitIcon, StandIcon } from './icons'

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

export function ActionButtons() {
  const sitting = usePlayer((s) => s.sitting)
  const canAsk = usePartner((s) => s.near && s.hug.phase === 'none')
  return (
    <div className="actions">
      {canAsk && !sitting && (
        <button type="button" className="round hug" onClick={askHug}>
          <HugIcon />
          <span>{uz.actions.hug}</span>
        </button>
      )}
      <PressButton name="action" label={sitting ? uz.actions.stand : uz.actions.sit}>
        {sitting ? <StandIcon /> : <SitIcon />}
      </PressButton>
      <PressButton name="jump" label={uz.actions.jump}>
        <JumpIcon />
      </PressButton>
    </div>
  )
}
