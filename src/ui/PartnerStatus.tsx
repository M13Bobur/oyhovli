import { usePartner } from '../stores/partner'
import { useSession } from '../stores/session'
import { uz } from '../texts/uz'

export function PartnerStatus() {
  const name = useSession((s) => s.partner?.name ?? '')
  const { linked, online } = usePartner()
  const state = !linked ? 'connecting' : online ? 'online' : 'offline'
  return (
    <output className="chip partner-status" data-state={state}>
      <span className="dot" aria-hidden="true" />
      <span className="ellipsis">{uz.partner[state](name)}</span>
    </output>
  )
}
