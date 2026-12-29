import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { checkConfig } from './config'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

export const configProblem = checkConfig(url, key)

/** Supabase'da yoqilgan kirish usullari (ochiq ma'lumot). */
export async function fetchAuthSettings(): Promise<unknown> {
  const reply = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key ?? '' }, signal: AbortSignal.timeout(6000) })
  if (!reply.ok) throw new Error(`auth settings ${reply.status}`)
  return reply.json()
}

let client: SupabaseClient | null = null

export function supabase(): SupabaseClient {
  if (configProblem || !url || !key) throw new Error(`Supabase sozlanmagan: ${configProblem}`)
  // Taklif havolasi ham # dan foydalanadi, shuning uchun URL'dan sessiya qidirilmaydi: kodni `oauth.ts` oladi.
  // PKCE: manzilda token emas, faqat shu telefonda ishlaydigan bir martalik kod keladi.
  return (client ??= createClient(url, key, { auth: { detectSessionInUrl: false, flowType: 'pkce' } }))
}
