import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { checkConfig } from './config'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

export const configProblem = checkConfig(url, key)

let client: SupabaseClient | null = null

export function supabase(): SupabaseClient {
  if (configProblem || !url || !key) throw new Error(`Supabase sozlanmagan: ${configProblem}`)
  // Taklif havolasi ham # dan foydalanadi, shuning uchun URL'dan sessiya qidirilmaydi.
  return (client ??= createClient(url, key, { auth: { detectSessionInUrl: false } }))
}
