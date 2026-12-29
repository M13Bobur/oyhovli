import { describe, expect, it } from 'vitest'
import { checkConfig } from './config'
import { cleanCode, codeFromHash, inviteLink, showCode } from './invite'

describe('taklif havolasi', () => {
  it('kod # dan keyin turadi va qaytib o\'qiladi', () => {
    const link = inviteLink('ABCD2345', 'https://oyhovli.uz/#eski')
    expect(link).toBe('https://oyhovli.uz/#taklif=ABCD2345')
    expect(codeFromHash(new URL(link).hash)).toBe('ABCD2345')
    expect(codeFromHash('#taklif=abc')).toBeNull()
    expect(codeFromHash('')).toBeNull()
  })

  it('kod ko\'rinishi', () => {
    expect(cleanCode(' abcd-2345 x')).toBe('ABCD2345')
    expect(showCode('ABCD2345')).toBe('ABCD-2345')
  })
})

describe('sozlama', () => {
  const url = 'https://abc.supabase.co'
  it('maxfiy kalitni rad etadi', () => {
    const jwt = (role: string) => `x.${btoa(JSON.stringify({ role }))}.y`
    expect(checkConfig(url, 'sb_secret_abc')).toBe('secret')
    expect(checkConfig(url, jwt('service_role'))).toBe('secret')
    expect(checkConfig(url, jwt('anon'))).toBeNull()
    expect(checkConfig(url, 'sb_publishable_abc')).toBeNull()
  })

  it('to\'ldirilmagan bo\'lsa bildiradi', () => {
    expect(checkConfig(undefined, undefined)).toBe('missing')
    expect(checkConfig('https://loyiha-id.supabase.co', 'sb_publishable_...')).toBe('missing')
  })
})
