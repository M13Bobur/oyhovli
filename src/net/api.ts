import type { uz } from '../texts/uz'
import type { CreatedInvite } from './invite'
import { supabase } from './supabase'

export type ErrorKey = keyof typeof uz.errors

/** Foydalanuvchiga ko'rsatiladigan xato. `key` — `uz.errors` dagi matn. */
export class AppError extends Error {
  constructor(readonly key: ErrorKey, cause?: unknown) {
    super(key, { cause })
  }
}

const AUTH_ERRORS: Record<string, ErrorKey> = {
  invalid_credentials: 'wrongLogin',
  email_exists: 'emailTaken',
  user_already_exists: 'emailTaken',
  weak_password: 'weakPassword',
  email_not_confirmed: 'emailNotConfirmed',
  over_request_rate_limit: 'tooManyRequests',
  over_email_send_rate_limit: 'tooManyRequests',
  email_address_invalid: 'badEmail',
  validation_failed: 'badEmail',
  signup_disabled: 'signupDisabled',
  email_provider_disabled: 'signupDisabled',
}

function fail(error: { code?: string; status?: number; message: string }): never {
  const key = AUTH_ERRORS[error.code ?? '']
  if (key) throw new AppError(key, error)
  console.error(error)
  throw new AppError(navigator.onLine === false || /fetch|network/i.test(error.message) ? 'offline' : 'unknown', error)
}

export interface Profile {
  id: string
  name: string
  characterId: string
}

export interface Couple {
  id: string
  startedOn: string
}

export async function signUp(email: string, password: string): Promise<void> {
  const { data, error } = await supabase().auth.signUp({ email, password })
  if (error) fail(error)
  // Sessiya kelmasa, Supabase'da "Confirm email" hali yoqilgan.
  if (!data.session) throw new AppError('confirmationOn')
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase().auth.signInWithPassword({ email, password })
  if (error) fail(error)
}

/** Faqat shu qurilmadan chiqadi. */
export async function signOut(): Promise<void> {
  const { error } = await supabase().auth.signOut({ scope: 'local' })
  if (error) fail(error)
}

/** Akkaunt serverda hali bormi: o'chirilgan akkauntning tokeni muddati tugaguncha yaroqli ko'rinadi. */
export async function accountExists(): Promise<boolean> {
  const { error } = await supabase().auth.getUser()
  if (!error) return true
  if (error.status === 401 || error.status === 403 || error.status === 404) return false
  return fail(error)
}

export async function loadState(userId: string): Promise<{ me: Profile | null; partner: Profile | null; couple: Couple | null }> {
  // RLS faqat o'zini va sherigini qaytaradi.
  const [profiles, couples] = await Promise.all([
    supabase().from('profiles').select('id, display_name, character_id'),
    supabase().from('couples').select('id, started_on').maybeSingle(),
  ])
  if (profiles.error) fail(profiles.error)
  if (couples.error) fail(couples.error)
  const rows = profiles.data.map((row): Profile => ({
    id: row.id as string,
    name: row.display_name as string,
    characterId: row.character_id as string,
  }))
  return {
    me: rows.find((p) => p.id === userId) ?? null,
    partner: rows.find((p) => p.id !== userId) ?? null,
    couple: couples.data && { id: couples.data.id as string, startedOn: couples.data.started_on as string },
  }
}

export async function createProfile(name: string, characterId: string): Promise<void> {
  const { error } = await supabase().from('profiles').insert({ display_name: name, character_id: characterId })
  // Takroriy bosish: profil allaqachon yaratilgan.
  if (error && error.code !== '23505') fail(error)
}

interface InviteReply {
  status: string
  code?: string
  expires_at?: string
}

const INVITE_ERRORS: Record<string, ErrorKey> = {
  invalid: 'inviteInvalid',
  used: 'inviteUsed',
  expired: 'inviteExpired',
  own_code: 'inviteOwn',
  too_many_attempts: 'inviteAttempts',
}

/** `false` — bu odam allaqachon juftlikda, holatni qayta yuklash kifoya. */
function checkReply(reply: InviteReply): boolean {
  if (reply.status === 'ok') return true
  if (reply.status === 'already_paired') return false
  throw new AppError(INVITE_ERRORS[reply.status] ?? 'unknown')
}

export async function createInvite(): Promise<CreatedInvite | null> {
  const { data, error } = await supabase().rpc('create_invite')
  if (error) fail(error)
  const reply = data as InviteReply
  if (!checkReply(reply) || !reply.code || !reply.expires_at) return null
  return { code: reply.code, expiresAt: reply.expires_at }
}

export async function acceptInvite(code: string): Promise<void> {
  const { data, error } = await supabase().rpc('accept_invite', { code })
  if (error) fail(error)
  checkReply(data as InviteReply)
}

export async function leaveCouple(): Promise<void> {
  const { error } = await supabase().rpc('leave_couple')
  if (error) fail(error)
}

export async function deleteAccount(): Promise<void> {
  const { error } = await supabase().rpc('delete_my_account')
  if (error) fail(error)
}
