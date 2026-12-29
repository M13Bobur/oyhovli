const PENDING = 'oyhovli.invite'
const CREATED = 'oyhovli.myInvite'

export interface CreatedInvite {
  code: string
  expiresAt: string
}

/** Foydalanuvchi yozgan kodni solishtiriladigan ko'rinishga keltiradi. */
export const cleanCode = (text: string): string => text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)

export const showCode = (code: string): string => (code.length > 4 ? `${code.slice(0, 4)}-${code.slice(4)}` : code)

/** Kod # dan keyin turadi: brauzer uni serverga yubormaydi va hosting logiga tushmaydi. */
export const inviteLink = (code: string, base: string): string => `${base.split('#')[0]}#taklif=${code}`

export function codeFromHash(hash: string): string | null {
  const code = cleanCode(new URLSearchParams(hash.replace(/^#/, '')).get('taklif') ?? '')
  return code.length === 8 ? code : null
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // Saqlab bo'lmasa, kod qo'lda kiritiladi.
  }
}

/** Havoladagi kodni ro'yxatdan o'tib bo'lguncha eslab qoladi va manzil satridan olib tashlaydi. */
export function rememberInviteFromUrl(): void {
  const code = codeFromHash(location.hash)
  if (!code) return
  write(PENDING, code)
  history.replaceState(null, '', location.pathname + location.search)
}

export const pendingInvite = (): string => read(PENDING) ?? ''

/** Server kodni qayta ko'rsatmaydi, shuning uchun yaratgan qurilmada muddati tugaguncha turadi. */
export function createdInvite(): CreatedInvite | null {
  try {
    const invite = JSON.parse(read(CREATED) ?? 'null') as CreatedInvite | null
    return invite && Date.parse(invite.expiresAt) > Date.now() ? invite : null
  } catch {
    return null
  }
}

export const saveCreatedInvite = (invite: CreatedInvite): void => write(CREATED, JSON.stringify(invite))

export function forgetInvites(): void {
  write(PENDING, null)
  write(CREATED, null)
}
