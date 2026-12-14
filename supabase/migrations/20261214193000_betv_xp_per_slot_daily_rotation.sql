-- BETV XP: garante que cada slot varie de um dia para o outro.
-- A rotação mista anterior mudava primeiro o slot 1, mas mantinha os slots
-- seguintes iguais por vários dias. Reutilizamos o seletor por slot, que evita
-- repetir a missão do mesmo slot em dias consecutivos.
alter function public.betv_xp_daily(date) rename to betv_xp_daily_before_per_slot_refresh;

create function public.betv_xp_daily(p_day date)
returns table(slot integer, key text, kind text, target integer, xp integer)
language sql stable set search_path='' as $$
  select v.slot, v.key, v.kind, v.target, v.xp
  from (values
    (date '2026-12-10',1,'play_3'::text,'play'::text,3,45),
    (date '2026-12-10',2,'view_4'::text,'view'::text,4,25),
    (date '2026-12-10',3,'comment_1'::text,'comment'::text,1,35),
    (date '2026-12-10',4,'profile_like_2'::text,'profile_like'::text,2,50),
    (date '2026-12-10',5,'visit_community'::text,'community'::text,1,15)
  ) as v(day,slot,key,kind,target,xp)
  where v.day = p_day

  union all

  select s.slot, m.key, m.kind, m.target, m.xp
  from generate_series(1,5) as s(slot)
  cross join lateral (
    select public.betv_xp_slot_pick(s.slot, (p_day - date '2026-01-01')) as picked
  ) k
  join public.betv_xp_missions m on m.key = k.picked
  where p_day <> date '2026-12-10'
  order by slot
$$;

revoke all on function public.betv_xp_daily(date) from public, anon, authenticated;
select pg_notify('pgrst', 'reload schema');
