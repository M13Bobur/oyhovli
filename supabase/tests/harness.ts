import { readFileSync, readdirSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'

/** Supabase'dagi rollar va auth sxemasining kichik nusxasi. Standart ruxsatlar ataylab keng: migratsiya ularni o'zi yopishi kerak. */
const SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  grant usage on schema auth, public to anon, authenticated;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema realtime;
  grant usage on schema realtime to authenticated, anon;
  create table realtime.messages (topic text, extension text, event text, payload jsonb, private boolean);
  alter table realtime.messages enable row level security;
  grant select, insert on realtime.messages to authenticated, anon;
  create function realtime.topic() returns text language sql stable
    as $$ select nullif(current_setting('realtime.topic', true), '') $$;
  create function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void
    language sql as $$ insert into realtime.messages values (topic, 'broadcast', event, payload, private) $$;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`

export async function createDatabase() {
  const db = new PGlite()
  await db.exec(SUPABASE)
  const folder = new URL('../migrations/', import.meta.url)
  for (const file of readdirSync(folder).sort()) await db.exec(readFileSync(new URL(file, folder), 'utf8'))

  /** So'rovni Data API kabi, foydalanuvchi roli va tokeni bilan bajaradi. */
  async function as<T>(user: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
    return db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ''])
      await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`)
      return (await tx.query<T>(sql, params)).rows
    })
  }

  /** Realtime serveri kanalga kirishda bajaradigan tekshiruv: o'qish va yozish ruxsati. */
  async function channelAccess(user: string | null, topic: string, extension = 'broadcast') {
    return db.transaction(async (tx) => {
      await tx.query('insert into realtime.messages (topic, extension) values ($1, $2)', [topic, extension])
      await tx.query("select set_config('request.jwt.claim.sub', $1, true), set_config('realtime.topic', $2, true)", [user ?? '', topic])
      await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`)
      const read = (await tx.query('select 1 from realtime.messages')).rows.length > 0
      let write = true
      try {
        await tx.query('insert into realtime.messages (topic, extension) values ($1, $2)', [topic, extension])
      } catch {
        write = false
      }
      await tx.rollback()
      return { read, write }
    })
  }

  async function addUser(name?: string, character = 'bunny'): Promise<string> {
    const { rows } = await db.query<{ id: string }>('insert into auth.users default values returning id')
    const id = rows[0]!.id
    if (name) await as(id, 'insert into public.profiles (display_name, character_id) values ($1, $2)', [name, character])
    return id
  }

  async function createInvite(user: string): Promise<string> {
    const [row] = await as<{ r: { status: string; code: string } }>(user, 'select public.create_invite() r')
    if (row?.r.status !== 'ok') throw new Error(`kod yaratilmadi: ${row?.r.status}`)
    return row.r.code
  }

  async function accept(user: string, code: string): Promise<string> {
    const [row] = await as<{ r: { status: string } }>(user, 'select public.accept_invite($1) r', [code])
    return row!.r.status
  }

  return { db, as, channelAccess, addUser, createInvite, accept }
}
