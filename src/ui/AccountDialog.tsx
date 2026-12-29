import { useEffect, useRef, useState } from 'react'
import { deleteAccount, leaveCouple, signOut, useSession } from '../stores/session'
import { uz } from '../texts/uz'
import { ErrorText } from './ErrorText'
import { useTask } from './useTask'

const DANGER = {
  leave: { warning: uz.account.leaveWarning, confirm: uz.account.leaveConfirm, act: leaveCouple },
  remove: { warning: uz.account.removeWarning, confirm: uz.account.removeConfirm, act: deleteAccount },
}

export function AccountDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const partner = useSession((s) => s.partner)
  const [asking, setAsking] = useState<keyof typeof DANGER | null>(null)
  const { busy, error, run, clear } = useTask()

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
  }, [])

  const ask = (what: keyof typeof DANGER | null) => {
    clear()
    setAsking(what)
  }

  return (
    <dialog ref={dialog} className="card" aria-labelledby="account-title" onClose={onClose}>
      <h2 id="account-title">{uz.account.title}</h2>
      {asking ? (
        <>
          <p>{DANGER[asking].warning}</p>
          <ErrorText error={error} />
          <button type="button" onClick={() => ask(null)} disabled={busy}>{uz.common.cancel}</button>
          <button type="button" className="danger" disabled={busy} onClick={() => run(async () => {
            await DANGER[asking].act()
            onClose()
          })}>
            {busy ? uz.common.wait : DANGER[asking].confirm}
          </button>
        </>
      ) : (
        <>
          {partner && <p>{uz.account.partner(partner.name)}</p>}
          <ErrorText error={error} />
          <button type="button" className="main" onClick={onClose}>{uz.common.close}</button>
          <button type="button" disabled={busy} onClick={() => run(signOut)}>{uz.common.signOut}</button>
          {partner && <button type="button" onClick={() => ask('leave')}>{uz.account.leave}</button>}
          <button type="button" onClick={() => ask('remove')}>{uz.account.remove}</button>
        </>
      )}
    </dialog>
  )
}
