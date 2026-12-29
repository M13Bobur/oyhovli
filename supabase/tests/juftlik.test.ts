import { beforeAll, describe, expect, it } from 'vitest'
import { createDatabase } from './harness'

let t: Awaited<ReturnType<typeof createDatabase>>
beforeAll(async () => {
  t = await createDatabase()
}, 60_000)

const count = async (user: string | null, table: string) =>
  (await t.as<{ n: number }>(user, `select count(*)::int n from public.${table}`))[0]!.n

async function pair(a = 'Lola', b = 'Anvar') {
  const first = await t.addUser(a)
  const second = await t.addUser(b, 'fox')
  expect(await t.accept(second, await t.createInvite(first))).toBe('ok')
  return [first, second] as const
}

describe('profil', () => {
  it('faqat o\'ziniki yaratiladi, ism va personaj tekshiriladi', async () => {
    const user = await t.addUser()
    const other = await t.addUser()
    const add = (name: string, character: string) =>
      t.as(user, 'insert into public.profiles (display_name, character_id) values ($1, $2)', [name, character])
    await expect(add('', 'bunny')).rejects.toThrow(/check constraint/)
    await expect(add(' Lola', 'bunny')).rejects.toThrow(/check constraint/)
    await expect(add('x'.repeat(25), 'bunny')).rejects.toThrow(/check constraint/)
    await expect(add('Lola', 'Bunny; drop')).rejects.toThrow(/check constraint/)
    await expect(
      t.as(user, "insert into public.profiles (id, display_name, character_id) values ($1, 'X', 'fox')", [other]),
    ).rejects.toThrow(/permission denied/)
    await add('Lola', 'yangi_personaj')
    expect(await count(user, 'profiles')).toBe(1)
  })
})

describe('taklif kodi', () => {
  it('8 belgili, bazada ochiq saqlanmaydi, 24 soat amal qiladi', async () => {
    const user = await t.addUser('Kod')
    const code = await t.createInvite(user)
    expect(code).toMatch(/^[2-9A-HJ-NP-Z]{8}$/)
    const { rows } = await t.db.query<{ row: string; hours: number }>(
      `select i::text as row, extract(epoch from expires_at - now()) / 3600 as hours from public.invites i where inviter_id = $1`, [user])
    expect(rows[0]!.row).not.toContain(code)
    expect(Number(rows[0]!.hours)).toBeCloseTo(24, 1)
  })

  it('kichik harf va chiziqcha bilan ham qabul qilinadi, ikkinchi marta ishlamaydi', async () => {
    const inviter = await t.addUser('A')
    const guest = await t.addUser('B')
    const third = await t.addUser('C')
    const code = await t.createInvite(inviter)
    expect(await t.accept(guest, `${code.slice(0, 4).toLowerCase()}-${code.slice(4)} `)).toBe('ok')
    expect(await t.accept(third, code)).toBe('used')
    expect(await t.accept(guest, code)).toBe('already_paired')
  })

  it("yangi kod eskisini bekor qiladi", async () => {
    const inviter = await t.addUser('A')
    const guest = await t.addUser('B')
    const old = await t.createInvite(inviter)
    await t.createInvite(inviter)
    expect(await t.accept(guest, old)).toBe('invalid')
  })

  it("o'z kodi va muddati o'tgan kod qabul qilinmaydi", async () => {
    const inviter = await t.addUser('A')
    const guest = await t.addUser('B')
    const code = await t.createInvite(inviter)
    expect(await t.accept(inviter, code)).toBe('own_code')
    await t.db.query("update public.invites set expires_at = now() - interval '1 second' where inviter_id = $1", [inviter])
    expect(await t.accept(guest, code)).toBe('expired')
  })

  it('soatiga 10 urinishdan keyin to\'g\'ri kod ham o\'tmaydi', async () => {
    const inviter = await t.addUser('A')
    const guesser = await t.addUser('B')
    const code = await t.createInvite(inviter)
    for (let i = 0; i < 10; i++) expect(await t.accept(guesser, 'WRONG')).toBe('invalid')
    expect(await t.accept(guesser, code)).toBe('too_many_attempts')
    await t.db.query("update public.invite_attempts set attempted_at = now() - interval '61 minutes' where user_id = $1", [guesser])
    expect(await t.accept(guesser, code)).toBe('ok')
  })

  it('juftlashgan odam yangi kod yarata olmaydi', async () => {
    const [first] = await pair()
    await expect(t.createInvite(first)).rejects.toThrow('already_paired')
  })

  it('profilsiz va kirmagan foydalanuvchi ishlata olmaydi', async () => {
    expect(await t.accept(await t.addUser(), 'ABCD')).toBe('no_profile')
    await expect(t.as(null, 'select public.create_invite()')).rejects.toThrow(/permission denied/)
    await expect(t.as(null, "select public.accept_invite('x')")).rejects.toThrow(/permission denied/)
  })
})

describe('juftlik', () => {
  it('uchinchi odam baza darajasida sig\'maydi', async () => {
    const [first] = await pair()
    const third = await t.addUser('Uch')
    const { rows } = await t.db.query<{ couple_id: string }>('select couple_id from public.couple_members where user_id = $1', [first])
    for (const slot of [1, 2, 3]) {
      await expect(t.db.query('insert into public.couple_members values ($1, $2, $3)', [rows[0]!.couple_id, slot, third])).rejects.toThrow()
    }
  })

  it('kun Toshkent vaqti bo\'yicha boshlanadi', async () => {
    const [first] = await pair()
    const [row] = await t.as<{ ok: boolean }>(first, "select started_on = (now() at time zone 'Asia/Tashkent')::date ok from public.couples")
    expect(row!.ok).toBe(true)
  })

  it('biri chiqsa, ikkalasi uchun ham tugaydi va qayta juftlashish mumkin', async () => {
    const [first, second] = await pair()
    await t.as(second, 'select public.leave_couple()')
    expect(await count(first, 'couples')).toBe(0)
    expect(await count(first, 'profiles')).toBe(1)
    expect(await t.accept(first, await t.createInvite(second))).toBe('ok')
  })

  it('akkaunt o\'chsa, sherik juftliksiz, lekin akkaunti bilan qoladi', async () => {
    const [first, second] = await pair()
    await t.as(first, 'select public.delete_my_account()')
    expect((await t.db.query('select 1 from auth.users where id = $1', [first])).rows).toHaveLength(0)
    expect((await t.db.query('select 1 from public.profiles where id = $1', [first])).rows).toHaveLength(0)
    expect(await count(second, 'couples')).toBe(0)
    expect(await count(second, 'profiles')).toBe(1)
  })
})

describe('RLS', () => {
  const TABLES = ['profiles', 'couples', 'couple_members', 'invites', 'invite_attempts']

  it('public sxemadagi har bir jadvalda yoqilgan', async () => {
    const { rows } = await t.db.query<{ relname: string }>(
      "select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")
    expect(rows).toEqual([])
  })

  it('juftlik faqat o\'zini ko\'radi, boshqa juftlik va begona ko\'rmaydi', async () => {
    const [first] = await pair('Bir', 'Ikki')
    await pair('Begona', 'Juftlik')
    const stranger = await t.addUser('Yolgiz')
    const names = await t.as<{ display_name: string }>(first, 'select display_name from public.profiles order by 1')
    expect(names.map((n) => n.display_name)).toEqual(['Bir', 'Ikki'])
    expect(await count(first, 'couples')).toBe(1)
    expect(await count(first, 'couple_members')).toBe(2)
    expect(await count(stranger, 'profiles')).toBe(1)
    expect(await count(stranger, 'couples')).toBe(0)
    expect(await count(stranger, 'couple_members')).toBe(0)
  })

  it('kirmagan odam hech bir jadvalni o\'qiy olmaydi', async () => {
    for (const table of TABLES) await expect(count(null, table)).rejects.toThrow(/permission denied/)
  })

  it('takliflar va urinishlar mijozga yopiq', async () => {
    const user = await t.addUser('A')
    for (const table of ['invites', 'invite_attempts']) await expect(count(user, table)).rejects.toThrow(/permission denied/)
  })

  it('juftlikni to\'g\'ridan-to\'g\'ri yaratib, o\'zgartirib yoki o\'chirib bo\'lmaydi', async () => {
    const [first] = await pair()
    for (const sql of [
      'insert into public.couples default values',
      "update public.couples set started_on = '2000-01-01'",
      'delete from public.couples',
      'delete from public.couple_members',
      `insert into public.couple_members select id, 1, '${first}' from public.couples`,
      "update public.profiles set display_name = 'X'",
      'delete from public.profiles',
      'delete from auth.users',
      "select private.hash_code('x')",
    ]) {
      await expect(t.as(first, sql), sql).rejects.toThrow(/permission denied/)
    }
  })
})

describe('jonli kanal', () => {
  const coupleOf = async (user: string) => (await t.as<{ id: string }>(user, 'select id from public.couples'))[0]!.id

  it('faqat shu juftlik a\'zolari tinglaydi va yuboradi', async () => {
    const [first, second] = await pair()
    const [outsider] = await pair()
    const lonely = await t.addUser('Yolgiz')
    const topic = `couple:${await coupleOf(first)}`
    for (const extension of ['broadcast', 'presence']) {
      expect(await t.channelAccess(first, topic, extension)).toEqual({ read: true, write: true })
      expect(await t.channelAccess(second, topic, extension)).toEqual({ read: true, write: true })
      for (const user of [outsider, lonely, null]) {
        expect(await t.channelAccess(user, topic, extension)).toEqual({ read: false, write: false })
      }
    }
    expect(await t.channelAccess(first, 'boshqa-kanal')).toEqual({ read: false, write: false })
    expect(await t.channelAccess(lonely, 'couple:')).toEqual({ read: false, write: false })
  })

  it('juftlik tugasa signal ketadi va kanal yopiladi', async () => {
    const [first, second] = await pair()
    const topic = `couple:${await coupleOf(first)}`
    await t.as(first, 'select public.leave_couple()')
    const { rows } = await t.db.query('select event, payload, private from realtime.messages where topic = $1', [topic])
    expect(rows).toEqual([{ event: 'couple_ended', payload: {}, private: true }])
    expect(await t.channelAccess(second, topic)).toEqual({ read: false, write: false })
  })

  it('signal xatosi juftlikdan chiqishni to\'xtatmaydi', async () => {
    const [first] = await pair()
    await t.db.exec('alter function realtime.send(jsonb, text, text, boolean) rename to send_off')
    await t.as(first, 'select public.leave_couple()')
    await t.db.exec('alter function realtime.send_off(jsonb, text, text, boolean) rename to send')
    expect(await count(first, 'couples')).toBe(0)
  })
})
