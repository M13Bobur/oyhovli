-- Oyhovli, 2-bosqich: profil, juftlik va taklif kodi.
-- Supabase Dashboard > SQL Editor'da bir marta, to'liq ishga tushiriladi.
-- Xato chiqsa hech narsa o'zgarmaydi: hammasi bitta tranzaksiyada.

begin;

-- Data API orqali ko'rinmaydigan yordamchi funksiyalar uchun.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------- jadvallar

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text not null
    check (display_name = btrim(display_name) and char_length(display_name) between 1 and 24),
  -- Faqat format: personajlar ro'yxati o'yin kodida, yangisi uchun migratsiya kerak emas.
  character_id text not null check (character_id ~ '^[a-z0-9_]{1,32}$'),
  created_at timestamptz not null default now()
);

create table public.couples (
  id uuid primary key default gen_random_uuid(),
  started_on date not null default (now() at time zone 'Asia/Tashkent')::date,
  created_at timestamptz not null default now()
);

create table public.couple_members (
  couple_id uuid not null references public.couples (id) on delete cascade,
  -- Faqat 1 va 2: uchinchi odam baza darajasida sig'maydi.
  slot smallint not null check (slot in (1, 2)),
  -- Bir kishi bir vaqtda faqat bitta juftlikda.
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  primary key (couple_id, slot)
);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  -- Kodning o'zi saqlanmaydi.
  code_hash bytea not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index invites_inviter_idx on public.invites (inviter_id);

create table public.invite_attempts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  attempted_at timestamptz not null default now()
);
create index invite_attempts_user_idx on public.invite_attempts (user_id, attempted_at);

-- --------------------------------------------------------------- ruxsatlar

-- security definer: siyosat ichida couple_members'ni o'qish RLS'ni cheksiz aylantirmasligi uchun.
create function private.my_couple_id() returns uuid
language sql stable security definer set search_path = ''
as $$ select couple_id from public.couple_members where user_id = (select auth.uid()) $$;

create function private.is_partner(other uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.couple_members
    where user_id = other and couple_id = private.my_couple_id()
  )
$$;

revoke all on function private.my_couple_id(), private.is_partner(uuid) from public, anon;
grant execute on function private.my_couple_id(), private.is_partner(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.invites enable row level security;
alter table public.invite_attempts enable row level security;

create policy "o'zi va sherigi ko'radi" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_partner(id)));

create policy "faqat o'z profilini yaratadi" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

create policy "faqat shu juftlik ko'radi" on public.couples
  for select to authenticated
  using (id = (select private.my_couple_id()));

create policy "faqat shu juftlik ko'radi" on public.couple_members
  for select to authenticated
  using (couple_id = (select private.my_couple_id()));

-- invites va invite_attempts uchun siyosat yo'q: mijoz ularni umuman ko'rmaydi.

-- Ruxsatlar aniq yoziladi, loyihaning standart sozlamasiga tayanilmaydi.
revoke all on public.profiles, public.couples, public.couple_members, public.invites, public.invite_attempts
  from public, anon, authenticated;
grant select on public.profiles, public.couples, public.couple_members to authenticated;
grant insert (display_name, character_id) on public.profiles to authenticated;

-- ------------------------------------------------------- server funksiyalari

create function private.lock_user(uid uuid) returns void
language sql volatile set search_path = ''
as $$ select pg_advisory_xact_lock(hashtextextended('oyhovli:user:' || uid::text, 0)) $$;
revoke all on function private.lock_user(uuid) from public, anon, authenticated;

create function private.hash_code(code text) returns bytea
language sql immutable set search_path = ''
as $$ select sha256(convert_to(code, 'UTF8')) $$;
revoke all on function private.hash_code(text) from public, anon, authenticated;

-- Yangi kod. Kod faqat shu javobda qaytadi, bazada hash qoladi. Eski kod bekor bo'ladi.
create function public.create_invite() returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  noise bytea;
  code text := '';
  deadline timestamptz := now() + interval '24 hours';
begin
  if me is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  perform private.lock_user(me);
  if not exists (select 1 from public.profiles where id = me) then
    return jsonb_build_object('status', 'no_profile');
  end if;
  if exists (select 1 from public.couple_members where user_id = me) then
    return jsonb_build_object('status', 'already_paired');
  end if;

  -- 8 belgi x 5 bit. UUID'ning birinchi 6 bayti to'liq tasodifiy, versiya bitlari 7-9-baytlarda.
  noise := substring(uuid_send(gen_random_uuid()) from 1 for 4)
        || substring(uuid_send(gen_random_uuid()) from 1 for 4);
  for i in 0..7 loop
    code := code || substr(alphabet, (get_byte(noise, i) % 32) + 1, 1);
  end loop;

  delete from public.invites where inviter_id = me and used_at is null;
  insert into public.invites (inviter_id, code_hash, expires_at)
  values (me, private.hash_code(code), deadline);

  return jsonb_build_object('status', 'ok', 'code', code, 'expires_at', deadline);
end
$$;

-- Kodni qabul qiladi va juftlikni yaratadi. Kutilgan xatolar exception emas, status bo'lib
-- qaytadi: exception urinishlar hisobini ham bekor qilib yuborardi.
create function public.accept_invite(code text) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  wanted bytea := private.hash_code(regexp_replace(upper(coalesce(code, '')), '[^A-Z0-9]', '', 'g'));
  inviter uuid;
  invite public.invites;
  new_couple uuid;
begin
  if me is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = me) then
    return jsonb_build_object('status', 'no_profile');
  end if;

  -- Bir odamning parallel so'rovlari chegarani aylanib o'tmasin.
  perform pg_advisory_xact_lock(hashtextextended('oyhovli:attempt:' || me::text, 0));
  delete from public.invite_attempts where user_id = me and attempted_at < now() - interval '1 hour';
  if (select count(*) from public.invite_attempts where user_id = me) >= 10 then
    return jsonb_build_object('status', 'too_many_attempts');
  end if;
  insert into public.invite_attempts (user_id) values (me);

  select i.inviter_id into inviter from public.invites i where i.code_hash = wanted;
  if inviter is null then
    return jsonb_build_object('status', 'invalid');
  end if;
  if inviter = me then
    return jsonb_build_object('status', 'own_code');
  end if;

  -- Doim bir xil tartibda qulflanadi: ikki kishi bir-birining kodini kiritsa ham tiqilib qolmaydi.
  perform private.lock_user(least(me, inviter));
  perform private.lock_user(greatest(me, inviter));

  select i.* into invite from public.invites i where i.code_hash = wanted for update;
  if not found then
    return jsonb_build_object('status', 'invalid');
  end if;
  if exists (select 1 from public.couple_members where user_id = me) then
    return jsonb_build_object('status', 'already_paired');
  end if;
  if invite.used_at is not null then
    return jsonb_build_object('status', 'used');
  end if;
  if invite.expires_at <= now() then
    return jsonb_build_object('status', 'expired');
  end if;
  if exists (select 1 from public.couple_members where user_id = inviter) then
    return jsonb_build_object('status', 'used');
  end if;

  insert into public.couples default values returning id into new_couple;
  insert into public.couple_members (couple_id, slot, user_id)
  values (new_couple, 1, inviter), (new_couple, 2, me);
  update public.invites set used_at = now() where id = invite.id;
  delete from public.invites where inviter_id in (me, inviter) and used_at is null;
  delete from public.invite_attempts where user_id = me;

  return jsonb_build_object('status', 'ok');
end
$$;

-- Juftlikni yakunlaydi: umumiy ma'lumot ikkalasi uchun ham o'chadi.
create function public.leave_couple() returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  delete from public.couples where id = private.my_couple_id();
end
$$;

-- Akkauntni o'chiradi. Profil, takliflar va urinishlar cascade bilan ketadi.
create function public.delete_my_account() returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  delete from public.couples where id = private.my_couple_id();
  delete from auth.users where id = me;
end
$$;

revoke all on function
  public.create_invite(), public.accept_invite(text), public.leave_couple(), public.delete_my_account()
  from public, anon, authenticated;
grant execute on function
  public.create_invite(), public.accept_invite(text), public.leave_couple(), public.delete_my_account()
  to authenticated;

commit;
