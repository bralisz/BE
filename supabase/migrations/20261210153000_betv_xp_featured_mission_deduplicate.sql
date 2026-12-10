-- Keep the featured-video mission only once; it is already part of the Dec 10 base rotation.
alter table public.betv_xp_missions drop constraint if exists betv_xp_missions_slot_check;
alter table public.betv_xp_missions add constraint betv_xp_missions_slot_check check (slot >= 1 and slot <= 5);
update public.betv_xp_missions
set slot=1,kind='play_featured',target=1,xp=40,active=true
where key='play_featured_interview';

create or replace function public.betv_xp_daily(p_day date)
returns table(slot integer,key text,kind text,target integer,xp integer)
language sql stable set search_path='' as $$
 select r.slot,r.key,r.kind,r.target,r.xp
 from public.betv_xp_daily_before_dec10_refresh(p_day) r
 order by r.slot
$$;
revoke all on function public.betv_xp_daily(date) from public,anon,authenticated;
select pg_notify('pgrst','reload schema');
