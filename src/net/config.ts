export type ConfigProblem = 'missing' | 'secret'

/** Eski service_role kaliti JWT bo'ladi, roli ichida yozilgan. */
function legacyRole(key: string): string | null {
  const payload = key.split('.')[1]
  if (!payload) return null
  try {
    return (JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { role?: string }).role ?? null
  } catch {
    return null
  }
}

/** Maxfiy kalit adashib .env ga tushsa, ilova umuman ulanmaydi. */
export function checkConfig(url?: string, key?: string): ConfigProblem | null {
  if (!url || !key || !/^https?:\/\//.test(url) || url.includes('loyiha-id') || key.endsWith('...')) return 'missing'
  if (key.startsWith('sb_secret_') || legacyRole(key) === 'service_role') return 'secret'
  return null
}
