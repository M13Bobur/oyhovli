export const PROVIDERS = ['google', 'apple'] as const
export type Provider = (typeof PROVIDERS)[number]

/** Google yoki Apple sahifasidan qaytganda manzilda keladigan javob. */
export type OAuthReply = { code: string } | { error: 'cancelled' | 'failed' }

export function parseReply(search: string, hash: string): OAuthReply | null {
  const query = new URLSearchParams(search)
  const code = query.get('code')
  if (code) return { code }
  const error = query.get('error') ?? new URLSearchParams(hash.replace(/^#/, '')).get('error')
  if (!error) return null
  return { error: error === 'access_denied' ? 'cancelled' : 'failed' }
}

let reply: OAuthReply | null = null

/** Javobni olib, manzil satrini tozalaydi: bir martalik kod tarixda qolmasin. */
export function rememberReplyFromUrl(): void {
  reply = parseReply(location.search, location.hash)
  if (reply) history.replaceState(null, '', location.pathname)
}

/** Kod bir marta ishlaydi, shuning uchun javob ham bir marta beriladi. */
export function takeReply(): OAuthReply | null {
  const taken = reply
  reply = null
  return taken
}
