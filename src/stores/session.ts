import { create } from 'zustand'
import * as api from '../net/api'
import { forgetInvites } from '../net/invite'
import { takeReply } from '../net/oauth'
import { configProblem, supabase } from '../net/supabase'

export type Stage = 'loading' | 'unconfigured' | 'failed' | 'signedOut' | 'needsProfile' | 'unpaired' | 'paired'

interface SessionState {
  stage: Stage
  userId: string | null
  me: api.Profile | null
  partner: api.Profile | null
  couple: api.Couple | null
  /** Juftlik sherik tomonidan yakunlangani haqida bir martalik xabar. */
  coupleEnded: boolean
  /** Google yoki Apple'dan kirmasdan qaytganda ko'rsatiladigan xato. */
  loginError: api.ErrorKey | null
}

const EMPTY = { userId: null, me: null, partner: null, couple: null, coupleEnded: false, loginError: null }

export const useSession = create<SessionState>()(() => ({
  ...EMPTY,
  stage: configProblem ? 'unconfigured' : 'loading',
}))

const { getState, setState } = useSession

let request = 0

/** Serverdagi holatni qayta o'qiydi. Kech kelgan eski javob yangisini bosib ketmaydi. */
export async function refresh(): Promise<void> {
  const { userId } = getState()
  if (!userId) return
  const mine = ++request
  try {
    const { me, partner, couple } = await api.loadState(userId)
    if (!me && !(await api.accountExists())) {
      await api.signOut()
      return
    }
    if (mine !== request || getState().userId !== userId) return
    const paired = couple !== null && partner !== null
    if (paired) forgetInvites()
    setState((s) => ({
      me,
      partner,
      couple,
      stage: !me ? 'needsProfile' : paired ? 'paired' : 'unpaired',
      coupleEnded: paired ? false : s.coupleEnded || s.stage === 'paired',
    }))
  } catch (error) {
    // Ishlab turgan ekran vaqtinchalik uzilish tufayli yopilmaydi.
    if (mine === request && getState().stage === 'loading') setState({ stage: 'failed' })
    console.warn('Holat yangilanmadi', error)
  }
}

export function retry(): void {
  setState({ stage: 'loading' })
  void refresh()
}

export async function leaveCouple(): Promise<void> {
  await api.leaveCouple()
  // O'zi chiqqan odamga "sherik chiqdi" deyilmaydi.
  setState({ stage: 'unpaired', couple: null, partner: null, coupleEnded: false })
  await refresh()
}

export async function deleteAccount(): Promise<void> {
  await api.deleteAccount()
  forgetInvites()
  await api.signOut()
}

export async function signOut(): Promise<void> {
  forgetInvites()
  await api.signOut()
}

let finishing = false

/** Google yoki Apple'dan qaytgan kodni sessiyaga almashtiradi. */
async function finishLogin(): Promise<void> {
  const reply = takeReply()
  if (!reply) return
  if ('error' in reply) {
    if (reply.error === 'failed') setState({ loginError: 'socialFailed' })
    return
  }
  finishing = true
  try {
    await api.finishSignIn(reply.code)
  } catch (error) {
    console.warn('Kirish tugamadi', error)
    const key = error instanceof api.AppError && error.key === 'offline' ? 'offline' : 'socialFailed'
    if (!getState().userId) setState({ stage: 'signedOut', loginError: key })
  } finally {
    finishing = false
  }
}

export function startSession(): () => void {
  if (configProblem) return () => undefined
  const { data } = supabase().auth.onAuthStateChange((_event, session) => {
    const userId = session?.user.id ?? null
    if (!userId) {
      // Kod almashtirilayotganda kirish ekrani bir lahza ko'rinib ketmasin.
      if (finishing) return
      request++
      setState((s) => ({ ...EMPTY, stage: 'signedOut', loginError: s.loginError }))
    } else if (userId !== getState().userId) {
      setState({ ...EMPTY, userId, stage: 'loading' })
      // Callback ichida Supabase so'rovi kutilsa, auth qulfi tiqilib qolishi mumkin.
      setTimeout(() => void refresh(), 0)
    }
  })
  void finishLogin()
  const onVisible = () => {
    if (!document.hidden) void refresh()
  }
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('online', onVisible)
  return () => {
    data.subscription.unsubscribe()
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('online', onVisible)
  }
}
