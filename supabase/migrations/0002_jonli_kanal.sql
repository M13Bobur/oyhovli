-- Oyhovli, 3-bosqich: juftlikning yopiq jonli kanali `couple:<id>`.
-- 0001_juftlik.sql dan keyin, SQL Editor'da bir marta to'liq ishga tushiriladi.

begin;

-- realtime.messages'da RLS Supabase tomonidan yoqilgan, uni qayta yoqish mumkin emas (jadval egasi boshqa).
create policy "faqat shu juftlik tinglaydi" on realtime.messages
  for select to authenticated
  using (
    extension in ('broadcast', 'presence')
    and (select realtime.topic()) = 'couple:' || (select private.my_couple_id())::text
  );

create policy "faqat shu juftlik yuboradi" on realtime.messages
  for insert to authenticated
  with check (
    extension in ('broadcast', 'presence')
    and (select realtime.topic()) = 'couple:' || (select private.my_couple_id())::text
  );

-- Juftlik tugaganda ikkinchi telefon darhol bilishi uchun. Faqat signal, ma'lumot yo'q.
create function private.announce_couple_ended() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send('{}'::jsonb, 'couple_ended', 'couple:' || old.id::text, true);
  return null;
exception when others then
  -- Signal ketmasa ham juftlikdan chiqish bajarilishi shart.
  raise warning 'couple_ended yuborilmadi: %', sqlerrm;
  return null;
end
$$;
revoke all on function private.announce_couple_ended() from public, anon, authenticated;

create trigger couple_ended after delete on public.couples
  for each row execute function private.announce_couple_ended();

commit;
