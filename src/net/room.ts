import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from './supabase'

const RETRY_MIN_MS = 1000
const RETRY_MAX_MS = 15_000

export interface RoomOptions {
  topic: string
  userId: string
  onMessage(event: string, payload: Record<string, unknown>): void
  /** Kimlar shu paytda uyda. */
  onPresence(userIds: ReadonlySet<string>): void
  /** Kimdir hozir kirdi: unga joriy holatni yuborish kerak. */
  onJoin(userId: string): void
  onLink(joined: boolean): void
}

export interface Room {
  send(event: string, payload?: object): void
  close(): void
}

/** Yopiq kanal. Uzilsa, 1 soniyadan 15 soniyagacha ortib boradigan oraliqda o'zi qayta ulanadi. */
export function openRoom(options: RoomOptions): Room {
  const { topic, userId, onMessage, onPresence, onJoin, onLink } = options
  const { realtime } = supabase()
  let channel: RealtimeChannel | null = null
  let joined = false
  let closed = false
  let attempt = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  /** Eski ulanishdan kech kelgan hodisalar shu raqam bilan ajratiladi. */
  let generation = 0

  function setJoined(value: boolean) {
    if (joined === value) return
    joined = value
    onLink(value)
  }

  function retry() {
    generation++
    setJoined(false)
    clearTimeout(timer)
    if (closed) return
    const delay = Math.min(RETRY_MAX_MS, RETRY_MIN_MS * 2 ** attempt++)
    timer = setTimeout(() => void connect(), delay * (0.8 + Math.random() * 0.4))
  }

  async function connect() {
    clearTimeout(timer)
    timer = undefined
    const mine = ++generation
    const current = () => mine === generation && !closed
    try {
      // Eski kanal ro'yxatda qolsa, kutubxona yangisi o'rniga o'shani qaytaradi.
      if (channel) await realtime.removeChannel(channel)
      if (!current()) return
      await realtime.setAuth()
      if (!current()) return
      const next = realtime.channel(topic, {
        config: { private: true, broadcast: { self: false, ack: false }, presence: { key: userId } },
      })
      channel = next
      next
        .on('broadcast', { event: '*' }, ({ event, payload }) => {
          if (current()) onMessage(event, (payload ?? {}) as Record<string, unknown>)
        })
        .on('presence', { event: 'sync' }, () => {
          if (current()) onPresence(new Set(Object.keys(next.presenceState())))
        })
        .on('presence', { event: 'join' }, ({ key }) => {
          if (current()) onJoin(key)
        })
        .subscribe((status, error) => {
          if (!current()) return
          if (status === 'SUBSCRIBED') {
            attempt = 0
            setJoined(true)
            void next.track({})
          } else {
            console.warn('Jonli kanal uzildi', status, error)
            retry()
          }
        })
    } catch (error) {
      console.warn('Jonli kanalga ulanib bo\'lmadi', error)
      if (current()) retry()
    }
  }

  /** Sahifa ko'rindi yoki internet qaytdi: navbatdagi urinish kutilmaydi. */
  function wake() {
    if (document.hidden || joined || timer === undefined) return
    attempt = 0
    void connect()
  }

  document.addEventListener('visibilitychange', wake)
  window.addEventListener('online', wake)
  void connect()

  return {
    send(event, payload = {}) {
      if (joined && channel) void channel.send({ type: 'broadcast', event, payload })
    },
    close() {
      closed = true
      generation++
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
      if (channel) void realtime.removeChannel(channel)
    },
  }
}
