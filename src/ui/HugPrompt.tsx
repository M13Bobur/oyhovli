import { acceptHug, cancelHug, declineHug, usePartner } from '../stores/partner'
import { useSession } from '../stores/session'
import { uz } from '../texts/uz'

export function HugPrompt() {
  const phase = usePartner((s) => s.hug.phase)
  const name = useSession((s) => s.partner?.name ?? '')
  if (phase !== 'asking' && phase !== 'asked') return null
  return (
    <div className="prompt" role="status">
      <p>{phase === 'asked' ? uz.hug.asked(name) : uz.hug.asking(name)}</p>
      <div className="row">
        {phase === 'asked' ? (
          <>
            <button type="button" className="main" onClick={acceptHug}>{uz.hug.accept}</button>
            <button type="button" onClick={declineHug}>{uz.hug.decline}</button>
          </>
        ) : (
          <button type="button" onClick={cancelHug}>{uz.common.cancel}</button>
        )}
      </div>
    </div>
  )
}
