import { describe, expect, it } from 'vitest'
import { parseReply } from './oauth'

describe('Google va Apple dan qaytish', () => {
  it('kodni oladi', () => expect(parseReply('?code=abc-1', '')).toEqual({ code: 'abc-1' }))
  it('bekor qilishni boshqa xatodan ajratadi', () => {
    expect(parseReply('?error=access_denied&error_description=x', '')).toEqual({ error: 'cancelled' })
    expect(parseReply('', '#error=server_error&error_code=500')).toEqual({ error: 'failed' })
  })
  it('oddiy manzil va taklif havolasiga tegmaydi', () => {
    expect(parseReply('', '')).toBeNull()
    expect(parseReply('?fps', '#taklif=ABCD2345')).toBeNull()
  })
})
