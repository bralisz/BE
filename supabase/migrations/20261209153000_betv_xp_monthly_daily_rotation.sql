-- Garante 31 combinações diárias distintas por mês para as cinco missões BETV XP.
-- A seleção usa um índice misto determinístico sobre o catálogo ativo de cada slot.
create or replace function public.betv_xp_daily(p_day date)
returns table(slot integer, key text, kind text, target integer, xp integer)
language sql stable set search_path='' as $$
  with slot_counts as (
    select m.slot, count(*)::integer as n
    from public.betv_xp_missions m
    where m.active
    group by m.slot
  ),
  seed as (
    select (((extract(year from p_day)::integer - 2000) * 12
      + extract(month from p_day)::integer - 1) * 31
      + extract(day from p_day)::integer - 1)::bigint as code
  ),
  slot_picks as (
    select s.slot, s.n,
      mod(
        (seed.code / coalesce((
          select product(previous.n)::bigint
          from slot_counts previous
          where previous.slot < s.slot
        ), 1)),
        s.n
      )::integer as pick_index
    from slot_counts s
    cross join seed
  )
  select picks.slot, chosen.key, chosen.kind, chosen.target, chosen.xp
  from slot_picks picks
  cross join lateral (
    select m.key, m.kind, m.target, m.xp
    from public.betv_xp_missions m
    where m.slot = picks.slot and m.active
    order by md5(m.key || ':' || picks.slot::text), m.key
    offset picks.pick_index
    limit 1
  ) chosen
  order by picks.slot
$$;

revoke all on function public.betv_xp_daily(date) from public, anon, authenticated;
