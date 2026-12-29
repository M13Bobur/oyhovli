import { useEffect, useState } from 'react'
import { loginOptions, signIn, signInWith, signUp, type LoginOptions } from '../net/api'
import { pendingInvite } from '../net/invite'
import { useSession } from '../stores/session'
import { uz } from '../texts/uz'
import { ErrorText } from '../ui/ErrorText'
import { AppleLogo, GoogleLogo } from '../ui/icons'
import { useTask } from '../ui/useTask'

const LOGOS = { google: GoogleLogo, apple: AppleLogo }

export function AuthScreen() {
  const invited = pendingInvite() !== ''
  const [options, setOptions] = useState<LoginOptions | null>(null)
  const [byEmail, setByEmail] = useState(false)
  const loginError = useSession((s) => s.loginError)
  const { busy, error, run, clear } = useTask()

  useEffect(() => {
    let alive = true
    void loginOptions().then((found) => {
      if (alive) setOptions(found)
    })
    return () => {
      alive = false
    }
  }, [])

  const social = options !== null && options.providers.length > 0

  return (
    <div className="page">
      <div className="card">
        <h1>{uz.appName}</h1>
        {invited ? <p className="notice">{uz.auth.invited}</p> : <p>{uz.auth.tagline}</p>}
        {!options && <p>{uz.common.loading}</p>}
        {options?.providers.map((provider) => {
          const Logo = LOGOS[provider]
          return (
            <button key={provider} type="button" className="provider" disabled={busy} onClick={() => run(() => signInWith(provider))}>
              <Logo />
              {uz.auth.with[provider]}
            </button>
          )
        })}
        {!byEmail && <ErrorText error={error ?? loginError} />}
        {social && options.email && !byEmail && (
          <button type="button" className="link" onClick={() => { clear(); setByEmail(true) }}>{uz.auth.byEmail}</button>
        )}
        {options && (social ? byEmail : true) && <EmailForm canCreate={!social} startCreating={!social && invited} />}
      </div>
    </div>
  )
}

/** Google yoki Apple yoqilgach email faqat eski akkauntlar uchun qoladi, yangisi ochilmaydi. */
function EmailForm({ canCreate, startCreating }: { canCreate: boolean; startCreating: boolean }) {
  const [creating, setCreating] = useState(startCreating)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, run, clear } = useTask()

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        void run(() => (creating ? signUp : signIn)(email.trim(), password))
      }}
    >
      <label className="field">
        {uz.auth.email}
        <input type="email" name="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">
        {uz.auth.password}
        <input
          type="password"
          name="password"
          autoComplete={creating ? 'new-password' : 'current-password'}
          required
          minLength={creating ? 8 : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      {creating && <p className="hint">{uz.auth.passwordHint}</p>}
      <ErrorText error={error} />
      <button type="submit" className="main" disabled={busy}>
        {busy ? uz.common.wait : creating ? uz.auth.signUp : uz.auth.signIn}
      </button>
      {canCreate && (
        <button type="button" className="link" onClick={() => { clear(); setCreating(!creating) }}>
          {creating ? uz.auth.toSignIn : uz.auth.toSignUp}
        </button>
      )}
    </form>
  )
}
