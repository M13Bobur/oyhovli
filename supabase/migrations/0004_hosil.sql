-- Oyhovli: pishgan hosilni yig'ish.
-- 0003_gul_va_xat.sql dan keyin, SQL Editor'da bir marta to'liq ishga tushiriladi.

begin;

-- Faqat to'liq yetilgan ekin olinadi, joyi bo'shaydi. 48 soat: src/game/growth.ts dagi `bloom`.
-- Sherik oldinroq yig'ib olgan bo'lsa yoki hali pishmagan bo'lsa, `not_ripe` qaytadi.
create function public.harvest_flower(flower uuid) returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  mine uuid := private.my_couple_id();
begin
  delete from public.flowers f
  where f.id = flower and f.couple_id = mine
    and f.grown_seconds
      + greatest(0, extract(epoch from least(now(), f.wet_until) - f.watered_at)) >= 48 * 3600;
  if not found then
    return jsonb_build_object('status', 'not_ripe');
  end if;
  -- O'chirishga trigger qo'yilmagan: juftlik tugaganda har bir ekin uchun signal ketmasin.
  begin
    perform realtime.send('{}'::jsonb, 'garden_changed', 'couple:' || mine::text, true);
  exception when others then
    raise warning 'garden_changed yuborilmadi: %', sqlerrm;
  end;
  return jsonb_build_object('status', 'ok');
end
$$;

revoke all on function public.harvest_flower(uuid) from public, anon, authenticated;
grant execute on function public.harvest_flower(uuid) to authenticated;

commit;
