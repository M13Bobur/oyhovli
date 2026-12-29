import { useEffect, useState } from 'react'
import { acceptInvite, createInvite } from '../net/api'
import { cleanCode, createdInvite, inviteLink, pendingInvite, saveCreatedInvite, showCode } from '../net/invite'
import { refresh, useSession } from '../stores/session'
import { uz } from '../texts/uz'
import { AccountDialog } from '../ui/AccountDialog'
import { ErrorText } from '../ui/ErrorText'
import { useTask } from '../ui/useTask'

const CHECK_MS = 5000
const CAN_SHARE = typeof navigator.share === 'function'

function CreateInvite() {
  const [invite, setInvite] = useState(createdInvite)
  const [copied, setCopied] = useState(false)
  const { busy, error, run } = useTask()
  const link = invite && inviteLink(invite.code, location.origin + location.pathname)

  // Sherik kodni qabul qilganini bilish uchun. Realtime kanal faqat juftlik ichida ishlaydi.
  useEffect(() => {
    if (!invite) return
    const timer = setInterval(() => {
      if (!document.hidden) void refresh()
    }, CHECK_MS)
    return () => clearInterval(timer)
  }, [invite])

  const create = () => run(async () => {
    const next = await createInvite()
    if (!next) return refresh()
    saveCreatedInvite(next)
    setInvite(next)
    setCopied(false)
  })

  async function send(url: string) {
    try {
      if (CAN_SHARE) await navigator.share({ title: uz.appName, text: uz.pair.shareText, url })
      else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
      }
    } catch {
      // Foydalanuvchi yopdi yoki brauzer ruxsat bermadi: havola ekranda turibdi.
    }
  }

  return (
    <section className="stack">
      <h2>{uz.pair.createTitle}</h2>
      {invite && link && (
        <>
          <output className="invite-code">{showCode(invite.code)}</output>
          {/* http (Wi-Fi sinovi) da ulashish va nusxalash yo'q, havola qo'lda olinadi. */}
          {CAN_SHARE || window.isSecureContext ? (
            <button type="button" className="main" onClick={() => send(link)}>
              {copied ? uz.pair.copied : CAN_SHARE ? uz.pair.share : uz.pair.copy}
            </button>
          ) : (
            <label className="field">
              {uz.pair.link}
              <input readOnly value={link} onFocus={(e) => e.target.select()} />
            </label>
          )}
          <p className="notice">{uz.pair.waiting}</p>
        </>
      )}
      <ErrorText error={error} />
      <button type="button" className={invite ? undefined : 'main'} disabled={busy} onClick={create}>
        {busy ? uz.common.wait : invite ? uz.pair.renew : uz.pair.create}
      </button>
      <p className="hint">{uz.pair.codeHint}</p>
    </section>
  )
}

function AcceptInvite() {
  const [code, setCode] = useState(() => showCode(pendingInvite()))
  const { busy, error, run } = useTask()
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        void run(async () => {
          await acceptInvite(cleanCode(code))
          await refresh()
        })
      }}
    >
      <h2>{uz.pair.acceptTitle}</h2>
      <label className="field">
        {uz.pair.code}
        <input
          className="code"
          name="code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          required
          pattern="\s*([A-Za-z0-9]\s*-?\s*){8}"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
      </label>
      <ErrorText error={error} />
      <button type="submit" className="main" disabled={busy}>{busy ? uz.common.wait : uz.pair.accept}</button>
    </form>
  )
}

export function PairScreen() {
  const me = useSession((s) => s.me)
  const ended = useSession((s) => s.coupleEnded)
  const [account, setAccount] = useState(false)
  return (
    <div className="page">
      <div className="card wide-card">
        <h1>{uz.pair.hello(me?.name ?? '')}</h1>
        {ended && <p className="notice" role="status">{uz.pair.ended}</p>}
        <p>{uz.pair.intro}</p>
        <div className="columns">
          <CreateInvite />
          <AcceptInvite />
        </div>
        <button type="button" className="link" onClick={() => setAccount(true)}>{uz.account.title}</button>
      </div>
      {account && <AccountDialog onClose={() => setAccount(false)} />}
    </div>
  )
}
