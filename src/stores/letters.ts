import { create } from 'zustand'
import * as api from '../net/api'
import { coalesce } from '../net/coalesce'
import { useSession } from './session'

const PAGE = 50

interface LettersState {
  /** Yangisi birinchi. */
  letters: readonly api.Letter[]
  loaded: boolean
  hasOlder: boolean
  /** Oyna yopilsa ham yozib bo'linmagan xat yo'qolmaydi. */
  draft: string
  /** Hozir yuborilayotgan xat matni. */
  pending: string | null
}

const EMPTY: LettersState = { letters: [], loaded: false, hasOlder: false, draft: '', pending: null }

export const useLetters = create<LettersState>()(() => EMPTY)
const { getState, setState } = useLetters

let limit = PAGE
let session = 0

export const loadLetters = coalesce(async () => {
  const mine = session
  try {
    const letters = await api.loadLetters(limit + 1)
    if (mine === session) setState({ letters: letters.slice(0, limit), hasOlder: letters.length > limit, loaded: true })
  } catch (error) {
    console.warn('Xatlar yangilanmadi', error)
  }
})

export const isUnread = (letter: api.Letter): boolean =>
  letter.readAt === null && letter.authorId !== useSession.getState().userId

export function loadOlder(): Promise<void> {
  limit += PAGE
  return loadLetters()
}

export async function sendLetter(): Promise<void> {
  const { draft } = getState()
  const mine = session
  setState({ draft: '', pending: draft.trim() })
  try {
    await api.sendLetter(draft)
    await loadLetters()
  } catch (error) {
    // Ketmagan xat yozuv maydoniga qaytadi.
    if (mine === session) setState({ draft: [draft, getState().draft].filter(Boolean).join('\n') })
    throw error
  } finally {
    if (mine === session) setState({ pending: null })
  }
}

export const setDraft = (draft: string): void => setState({ draft })

/** Ekranda ko'ringan xatlarni o'qilgan deb belgilaydi. */
export async function markRead(ids: string[]): Promise<void> {
  try {
    await api.markLettersRead(ids)
    await loadLetters()
  } catch (error) {
    console.warn('Xat belgilanmadi', error)
  }
}

export function openLetters(): () => void {
  session++
  limit = PAGE
  void loadLetters()
  return () => {
    session++
    setState(EMPTY)
  }
}
