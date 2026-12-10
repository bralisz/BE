-- Restore the featured-video mission in the Dec 10 daily rotation.
insert into public.betv_xp_missions (key,slot,kind,target,xp,active)
values ('play_featured_interview',6,'play_featured',1,40,true)
on conflict (key) do update
set slot=excluded.slot,kind=excluded.kind,target=excluded.target,xp=excluded.xp,active=true;

create or replace function public.betv_xp_daily(p_day date)
returns table(slot integer,key text,kind text,target integer,xp integer)
language sql stable set search_path='' as $$
 select r.slot,r.key,r.kind,r.target,r.xp
 from public.betv_xp_daily_before_dec10_refresh(p_day) r
 union all
 select 6,'play_featured_interview'::text,'play_featured'::text,1,40
 where p_day=date '2026-12-10'
 order by slot
$$;
revoke all on function public.betv_xp_daily(date) from public,anon,authenticated;
select pg_notify('pgrst','reload schema');
