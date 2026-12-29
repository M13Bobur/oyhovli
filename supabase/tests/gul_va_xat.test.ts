import { beforeAll, describe, expect, it } from 'vitest'
import { createDatabase } from './harness'

let t: Awaited<ReturnType<typeof createDatabase>>
beforeAll(async () => {
  t = await createDatabase()
}, 60_000)

async function pair() {
  const first = await t.addUser('Lola')
  const second = await t.addUser('Anvar', 'fox')
  expect(await t.accept(second, await t.createInvite(first))).toBe('ok')
  return [first, second] as const
}

const call = async (user: string | null, sql: string, params: unknown[] = []) =>
  (await t.as<{ r: { status: string } }>(user, `select public.${sql} r`, params))[0]!.r?.status
const plant = (user: string | null, plot: number, kind = 'tulip') => call(user, 'plant_flower($1, $2)', [plot, kind])
const flowers = (user: string) =>
  t.as<{ id: string; plot_index: number; grown_seconds: number; wet: boolean }>(
    user, 'select id, plot_index, grown_seconds, wet_until > now() wet from public.flowers order by plot_index')
const letters = (user: string) =>
  t.as<{ id: string; body: string; author_id: string; read_at: string | null }>(
    user, 'select id, body, author_id, read_at from public.letters order by created_at')
const age = (id: string, hours: number) =>
  t.db.query(`update public.flowers set watered_at = watered_at - make_interval(hours => $2),
    wet_until = wet_until - make_interval(hours => $2) where id = $1`, [id, hours])
const signals = async (event: string) =>
  (await t.db.query<{ payload: unknown }>('delete from realtime.messages where event = $1 returning payload', [event])).rows

describe('gullar', () => {
  it('ikkalasi ekadi va ko\'radi, bitta joyga bitta gul', async () => {
    const [first, second] = await pair()
    expect(await plant(first, 0)).toBe('ok')
    expect(await plant(second, 0, 'daisy')).toBe('taken')
    expect(await plant(second, 11)).toBe('ok')
    expect((await flowers(first)).map((f) => f.plot_index)).toEqual([0, 11])
    await expect(plant(first, 12)).rejects.toThrow(/check constraint/)
    await expect(plant(first, 1, 'Yomon nom')).rejects.toThrow(/check constraint/)
  })

  it('o\'sish faqat nam vaqtni hisoblaydi', async () => {
    const [first, second] = await pair()
    await plant(first, 3)
    const id = (await flowers(first))[0]!.id
    await age(id, 10)
    expect(await call(second, 'water_flower($1)', [id])).toBe('ok')
    expect((await flowers(first))[0]!.grown_seconds).toBeCloseTo(10 * 3600, -1)
    // 100 soat sug'orilmasa, faqat 24 soati qo'shiladi.
    await age(id, 100)
    expect((await flowers(first))[0]!.wet).toBe(false)
    await call(first, 'water_flower($1)', [id])
    const [flower] = await flowers(first)
    expect(flower!.grown_seconds).toBeCloseTo(34 * 3600, -1)
    expect(flower!.wet).toBe(true)
  })

  it('faqat pishgani yig\'iladi, joyi bo\'shaydi', async () => {
    const [first, second] = await pair()
    const [stranger] = await pair()
    await plant(first, 5, 'tomato')
    await plant(first, 6, 'carrot')
    const [tomato, carrot] = await flowers(first)
    await age(tomato!.id, 24)
    await call(first, 'water_flower($1)', [tomato!.id])
    await age(tomato!.id, 23)
    expect(await call(second, 'harvest_flower($1)', [tomato!.id])).toBe('not_ripe')
    await age(tomato!.id, 1)
    // Uzoq qurigan ekin pishmaydi: faqat 24 soat o'sgan.
    await age(carrot!.id, 500)
    expect(await call(first, 'harvest_flower($1)', [carrot!.id])).toBe('not_ripe')
    expect(await call(stranger, 'harvest_flower($1)', [tomato!.id])).toBe('not_ripe')
    await expect(call(null, 'harvest_flower($1)', [tomato!.id])).rejects.toThrow(/permission denied/)
    await signals('garden_changed')
    expect(await call(second, 'harvest_flower($1)', [tomato!.id])).toBe('ok')
    expect(await signals('garden_changed')).toEqual([{ payload: {} }])
    expect(await call(first, 'harvest_flower($1)', [tomato!.id])).toBe('not_ripe')
    expect((await flowers(first)).map((f) => f.plot_index)).toEqual([6])
    expect(await plant(first, 5, 'pumpkin')).toBe('ok')
  })

  it('begona ko\'rmaydi, sug\'orolmaydi, to\'g\'ridan-to\'g\'ri yozib bo\'lmaydi', async () => {
    const [first] = await pair()
    const [stranger] = await pair()
    const lonely = await t.addUser('Yolgiz')
    await plant(first, 0)
    const id = (await flowers(first))[0]!.id
    expect(await flowers(stranger)).toEqual([])
    expect(await call(stranger, 'water_flower($1)', [id])).toBe('not_found')
    expect(await call(lonely, 'water_flower($1)', [id])).toBe('not_found')
    expect(await plant(lonely, 0)).toBe('no_couple')
    await expect(plant(null, 0)).rejects.toThrow(/permission denied/)
    for (const sql of ['update public.flowers set grown_seconds = 999999', 'delete from public.flowers', 'delete from public.letters']) {
      await expect(t.as(first, sql)).rejects.toThrow(/permission denied/)
    }
  })
})

describe('xatlar', () => {
  it('sherik oladi, faqat qabul qiluvchi o\'qilgan deb belgilaydi', async () => {
    const [first, second] = await pair()
    const text = 'Salom!\n"Iqtibos" va <b>belgi</b> 🌷'
    expect(await call(first, 'send_letter($1)', [`  ${text}\n `])).toBe('ok')
    const [letter] = await letters(second)
    expect(letter).toMatchObject({ body: text, author_id: first, read_at: null })
    await t.as(first, 'select public.mark_letters_read($1)', [[letter!.id]])
    expect((await letters(first))[0]!.read_at).toBeNull()
    await t.as(second, 'select public.mark_letters_read($1)', [[letter!.id]])
    expect((await letters(first))[0]!.read_at).not.toBeNull()
  })

  it('uzunlik va kunlik chegara', async () => {
    const [first] = await pair()
    expect(await call(first, 'send_letter($1)', [' \n '])).toBe('bad_length')
    expect(await call(first, 'send_letter($1)', ['x'.repeat(1001)])).toBe('bad_length')
    expect(await call(first, 'send_letter($1)', ['x'.repeat(1000)])).toBe('ok')
    await t.db.query(`insert into public.letters (couple_id, author_id, body)
      select couple_id, user_id, 'x' from public.couple_members, generate_series(1, 99) where user_id = $1`, [first])
    expect(await call(first, 'send_letter($1)', ['yana'])).toBe('too_many')
  })

  it('begona ko\'rmaydi va belgilay olmaydi', async () => {
    const [first] = await pair()
    const [stranger] = await pair()
    await call(first, 'send_letter($1)', ['sir'])
    const id = (await letters(first))[0]!.id
    expect(await letters(stranger)).toEqual([])
    await t.as(stranger, 'select public.mark_letters_read($1)', [[id]])
    expect((await letters(first))[0]!.read_at).toBeNull()
    expect(await call(await t.addUser('Yolgiz'), 'send_letter($1)', ['x'])).toBe('no_couple')
  })
})

it('signalda matn yo\'q, juftlik tugasa hammasi o\'chadi', async () => {
  const [first, second] = await pair()
  await t.db.exec('delete from realtime.messages')
  await plant(first, 0)
  await call(first, 'send_letter($1)', ['maxfiy gap'])
  expect(await signals('garden_changed')).toEqual([{ payload: {} }])
  expect(await signals('letters_changed')).toEqual([{ payload: {} }])
  await t.as(second, 'select public.leave_couple()')
  expect(await flowers(first)).toEqual([])
  expect((await t.db.query('select 1 from public.letters where author_id = $1', [first])).rows).toEqual([])
})
