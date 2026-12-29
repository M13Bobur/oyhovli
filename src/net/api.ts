import type { uz } from '../texts/uz'
import type { Flower } from '../game/growth'
import type { CreatedInvite } from './invite'
import { PROVIDERS, type Provider } from './oauth'
import { fetchAuthSettings, supabase } from './supabase'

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

export interface LoginOptions {
  providers: Provider[]
  email: boolean
}

/** Tugma faqat Supabase'da yoqilgan usulga chiqadi. Bilib bo'lmasa, email qoladi. */
export async function loginOptions(): Promise<LoginOptions> {
  try {
    const { external } = (await fetchAuthSettings()) as { external: Record<string, boolean> }
    return { providers: PROVIDERS.filter((name) => external[name] === true), email: external.email === true }
  } catch (error) {
    console.warn("Kirish usullari o'qilmadi", error)
    return { providers: [], email: true }
  }
}

/** Google yoki Apple sahifasiga o'tadi, u yerdan shu manzilga bir martalik kod bilan qaytadi. */
export async function signInWith(provider: Provider): Promise<void> {
  const { error } = await supabase().auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${location.origin}/`,
      // Telefonda bir nechta Google akkaunt bo'lsa, qaysi biri ekanini so'raydi.
      ...(provider === 'google' && { queryParams: { prompt: 'select_account' } }),
    },
  })
  if (error) fail(error)
}

export async function finishSignIn(code: string): Promise<void> {
  const { error } = await supabase().auth.exchangeCodeForSession(code)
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

export interface Letter {
  id: string
  authorId: string
  body: string
  createdAt: string
  readAt: string | null
}

/** Gullar va server soati bilan farq: o'sish telefon soatiga bog'liq bo'lmasin. */
export async function loadGarden(): Promise<{ flowers: Flower[]; clockOffset: number }> {
  const asked = Date.now()
  const [flowers, clock] = await Promise.all([
    supabase().from('flowers').select('id, plot_index, species, grown_seconds, watered_at, wet_until'),
    supabase().rpc('server_now').then((reply) => ({ ...reply, middle: (asked + Date.now()) / 2 })),
  ])
  if (flowers.error) fail(flowers.error)
  if (clock.error) fail(clock.error)
  return {
    flowers: flowers.data.map((row): Flower => ({
      id: row.id as string,
      plot: row.plot_index as number,
      species: row.species as string,
      grownSeconds: row.grown_seconds as number,
      wateredAt: Date.parse(row.watered_at as string),
      wetUntil: Date.parse(row.wet_until as string),
    })),
    clockOffset: Date.parse(clock.data as string) - clock.middle,
  }
}

export async function plantFlower(plot: number, species: string): Promise<void> {
  const { data, error } = await supabase().rpc('plant_flower', { plot, kind: species })
  if (error) fail(error)
  if ((data as { status: string }).status === 'no_couple') throw new AppError('unknown')
  // 'taken': sherik oldinroq ekdi, qayta yuklanganda uning guli ko'rinadi.
}

export async function waterFlower(id: string): Promise<void> {
  const { error } = await supabase().rpc('water_flower', { flower: id })
  if (error) fail(error)
}

export async function harvestFlower(id: string): Promise<void> {
  const { error } = await supabase().rpc('harvest_flower', { flower: id })
  if (error) fail(error)
  // 'not_ripe': sherik oldinroq yig'ib oldi, qayta yuklanganda joy bo'sh ko'rinadi.
}

export async function loadLetters(limit: number): Promise<Letter[]> {
  const { data, error } = await supabase()
    .from('letters')
    .select('id, author_id, body, created_at, read_at')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) fail(error)
  return data.map((row): Letter => ({
    id: row.id as string,
    authorId: row.author_id as string,
    body: row.body as string,
    createdAt: row.created_at as string,
    readAt: row.read_at as string | null,
  }))
}

export async function sendLetter(body: string): Promise<void> {
  const { data, error } = await supabase().rpc('send_letter', { body })
  if (error) fail(error)
  const { status } = data as { status: string }
  if (status !== 'ok') throw new AppError(status === 'too_many' ? 'lettersLimit' : 'unknown')
}

export async function markLettersRead(ids: string[]): Promise<void> {
  const { error } = await supabase().rpc('mark_letters_read', { ids })
  if (error) fail(error)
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
