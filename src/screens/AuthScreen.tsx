import { useState } from 'react'
import { signIn, signUp } from '../net/api'
import { pendingInvite } from '../net/invite'
import { uz } from '../texts/uz'
import { ErrorText } from '../ui/ErrorText'
import { useTask } from '../ui/useTask'

export function AuthScreen() {
  const invited = pendingInvite() !== ''
  const [creating, setCreating] = useState(invited)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, run, clear } = useTask()

  return (
    <div className="page">
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault()
          void run(() => (creating ? signUp : signIn)(email.trim(), password))
        }}
      >
        <h1>{uz.appName}</h1>
        {invited ? <p className="notice">{uz.auth.invited}</p> : <p>{uz.auth.tagline}</p>}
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
        <button type="button" className="link" onClick={() => { clear(); setCreating(!creating) }}>
          {creating ? uz.auth.toSignIn : uz.auth.toSignUp}
        </button>
      </form>
    </div>
  )
}
