-- Oyhovli, 4-bosqich: gullar va xatlar.
-- 0002_jonli_kanal.sql dan keyin, SQL Editor'da bir marta to'liq ishga tushiriladi.

begin;

create table public.flowers (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  plot_index smallint not null check (plot_index between 0 and 11),
  -- Faqat format: gul turlari o'yin kodida.
  species text not null check (species ~ '^[a-z0-9_]{1,32}$'),
  planted_by uuid references public.profiles (id) on delete set null,
  planted_at timestamptz not null default now(),
  -- Oxirgi sug'orishgacha yig'ilgan o'sish. Qolgani vaqtdan hisoblanadi, cron kerak emas.
  grown_seconds integer not null default 0 check (grown_seconds >= 0),
  watered_at timestamptz not null default now(),
  wet_until timestamptz not null default now() + interval '24 hours',
  unique (couple_id, plot_index)
);
create index flowers_planted_by_idx on public.flowers (planted_by);

create table public.letters (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (body = btrim(body, E' \t\r\n') and char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index letters_couple_idx on public.letters (couple_id, created_at desc);
create index letters_author_idx on public.letters (author_id, created_at);

alter table public.flowers enable row level security;
alter table public.letters enable row level security;

create policy "faqat shu juftlik ko'radi" on public.flowers
  for select to authenticated using (couple_id = (select private.my_couple_id()));
create policy "faqat shu juftlik ko'radi" on public.letters
  for select to authenticated using (couple_id = (select private.my_couple_id()));

revoke all on public.flowers, public.letters from public, anon, authenticated;
grant select on public.flowers, public.letters to authenticated;

create function public.server_now() returns timestamptz
language sql stable set search_path = ''
as $$ select now() $$;

create function public.plant_flower(plot integer, kind text) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  mine uuid := private.my_couple_id();
begin
  if mine is null then
    return jsonb_build_object('status', 'no_couple');
  end if;
  insert into public.flowers (couple_id, plot_index, species, planted_by)
  values (mine, plot, kind, auth.uid())
  on conflict (couple_id, plot_index) do nothing;
  -- Ikkalasi bir joyga bir vaqtda eksa, birinchisi qoladi.
  return jsonb_build_object('status', case when found then 'ok' else 'taken' end);
end
$$;

create function public.water_flower(flower uuid) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
begin
  update public.flowers f set
    grown_seconds = f.grown_seconds
      + greatest(0, floor(extract(epoch from least(now(), f.wet_until) - f.watered_at)))::integer,
    watered_at = now(),
    wet_until = now() + interval '24 hours'
  where f.id = flower and f.couple_id = private.my_couple_id();
  return jsonb_build_object('status', case when found then 'ok' else 'not_found' end);
end
$$;

create function public.send_letter(body text) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  mine uuid := private.my_couple_id();
  content text := btrim(coalesce(body, ''), E' \t\r\n');
begin
  if mine is null then
    return jsonb_build_object('status', 'no_couple');
  end if;
  if char_length(content) not between 1 and 1000 then
    return jsonb_build_object('status', 'bad_length');
  end if;
  perform private.lock_user(me);
  if (select count(*) from public.letters l
      where l.author_id = me and l.created_at > now() - interval '1 day') >= 100 then
    return jsonb_build_object('status', 'too_many');
  end if;
  insert into public.letters (couple_id, author_id, body) values (mine, me, content);
  return jsonb_build_object('status', 'ok');
end
$$;

-- Faqat sherik yozgan xatlarni o'qilgan deb belgilaydi.
create function public.mark_letters_read(ids uuid[]) returns void
language sql volatile security definer set search_path = ''
as $$
  update public.letters set read_at = now()
  where id = any (ids) and read_at is null
    and couple_id = private.my_couple_id() and author_id <> auth.uid()
$$;

revoke all on function
  public.server_now(), public.plant_flower(integer, text), public.water_flower(uuid),
  public.send_letter(text), public.mark_letters_read(uuid[])
  from public, anon, authenticated;
grant execute on function
  public.server_now(), public.plant_flower(integer, text), public.water_flower(uuid),
  public.send_letter(text), public.mark_letters_read(uuid[])
  to authenticated;

-- Ikkinchi telefonga faqat "yangilandi" signali ketadi, xat matni emas.
create function private.announce_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send('{}'::jsonb, tg_argv[0], 'couple:' || new.couple_id::text, true);
  return null;
exception when others then
  raise warning '% yuborilmadi: %', tg_argv[0], sqlerrm;
  return null;
end
$$;
revoke all on function private.announce_change() from public, anon, authenticated;

create trigger garden_changed after insert or update on public.flowers
  for each row execute function private.announce_change('garden_changed');
create trigger letters_changed after insert or update on public.letters
  for each row execute function private.announce_change('letters_changed');

commit;
