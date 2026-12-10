-- BETV: corrige tags da loja de XP e amplia a rotação de missões diárias.
alter table public.profiles drop constraint if exists profiles_community_tag_check;
alter table public.profiles add constraint profiles_community_tag_check check (
  community_tag = any(array['','avocado','eyelash','blohsh','billie_fan','boaf','happier_than_ever',
    'ocean_eyes','bellyache','bad_guy','lovely','lunch','chihiro','what_was_i_made_for','lamour_de_ma_vie',
    'nda','the_diner','your_power','everything_i_wanted']::text[])
);
alter table public.profiles drop constraint if exists profiles_community_tags_check;
alter table public.profiles add constraint profiles_community_tags_check check (
  community_tags <@ array['avocado','eyelash','blohsh','billie_fan','boaf','happier_than_ever',
    'ocean_eyes','bellyache','bad_guy','lovely','lunch','chihiro','what_was_i_made_for','lamour_de_ma_vie',
    'nda','the_diner','your_power','everything_i_wanted']::text[]
  and array_position(community_tags,''::text) is null
);
create or replace function public.set_my_community_tag(p_tag text)
returns text language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_tag text:=lower(trim(coalesce(p_tag,''))); v_owned text[];
begin
 if v_uid is null then raise exception 'authentication_required' using errcode='42501'; end if;
 if v_tag not in ('','avocado','eyelash','blohsh','billie_fan','boaf','happier_than_ever',
   'ocean_eyes','bellyache','bad_guy','lovely','lunch','chihiro','what_was_i_made_for','lamour_de_ma_vie',
   'nda','the_diner','your_power','everything_i_wanted') then
   raise exception 'invalid_community_tag' using errcode='22023';
 end if;
 select coalesce(community_tags,'{}'::text[]) into v_owned from public.profiles where id=v_uid;
 if not found then raise exception 'profile_not_found' using errcode='P0002'; end if;
 if v_tag<>'' and not (v_tag=any(v_owned)) then raise exception 'tag_not_owned' using errcode='42501'; end if;
 update public.profiles set community_tag=v_tag,updated_at=clock_timestamp() where id=v_uid;
 return v_tag;
end; $$;
revoke all on function public.set_my_community_tag(text) from public,anon;
grant execute on function public.set_my_community_tag(text) to authenticated;

create or replace function public.betv_xp_unlock_tag(p_tag text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_tag text:=lower(btrim(coalesce(p_tag,''))); v_req record; v_xp integer; v_days integer;
begin
 if v_uid is null then raise exception 'authentication_required' using errcode='42501'; end if;
 select * into v_req from public.betv_xp_tags where tag=v_tag;
 if not found then raise exception 'invalid_tag' using errcode='22023'; end if;
 select w.xp,w.active_days into v_xp,v_days from public.betv_xp_wallets w where w.user_id=v_uid;
 if not found or v_xp<v_req.xp_required or v_days<v_req.days_required then raise exception 'tag_locked' using errcode='42501'; end if;
 update public.profiles set
   community_tags=case when v_tag=any(coalesce(community_tags,'{}'::text[])) then coalesce(community_tags,'{}'::text[]) else array_append(coalesce(community_tags,'{}'::text[]),v_tag) end,
   community_tag=case when coalesce(community_tag,'')='' then v_tag else community_tag end,
   updated_at=clock_timestamp()
 where id=v_uid;
 if not found then raise exception 'profile_not_found' using errcode='P0002'; end if;
 return jsonb_build_object('tag',v_tag,'owned',true);
end; $$;

insert into public.betv_xp_missions(key,slot,kind,target,xp,active) values
 ('play_5',1,'play',5,70,true),('play_6',1,'play',6,80,true),('play_7',1,'play',7,90,true),
 ('view_2',2,'view',2,15,true),('view_4',2,'view',4,25,true),('view_8',2,'view',8,45,true),
 ('save_3',2,'save',3,60,true),('save_4',2,'save',4,75,true),
 ('comment_3',3,'comment',3,80,true),('comment_4',3,'comment',4,95,true),
 ('comment_like_3',3,'comment_like',3,35,true),('comment_like_5',3,'comment_like',5,60,true),
 ('profile_like_3',4,'profile_like',3,70,true),('profile_like_4',4,'profile_like',4,90,true),
 ('follow_3',4,'follow',3,75,true),('follow_5',4,'follow',5,105,true),
 ('visit_community_again',5,'community',1,20,true),('visit_store_again',5,'store',1,20,true),
 ('visit_ranking_again',5,'ranking',1,20,true),('share_profile_again',5,'share',1,40,true)
on conflict(key) do update set slot=excluded.slot,kind=excluded.kind,target=excluded.target,xp=excluded.xp,active=excluded.active;

alter function public.betv_xp_daily(date) rename to betv_xp_daily_before_dec10_refresh;
create function public.betv_xp_daily(p_day date)
returns table(slot integer,key text,kind text,target integer,xp integer)
language sql stable set search_path='' as $$
 select v.slot,v.key,v.kind,v.target,v.xp from (values
  (date '2026-12-10',1,'play_3'::text,'play'::text,3,45),
  (date '2026-12-10',2,'view_4'::text,'view'::text,4,25),
  (date '2026-12-10',3,'comment_1'::text,'comment'::text,1,35),
  (date '2026-12-10',4,'profile_like_2'::text,'profile_like'::text,2,50),
  (date '2026-12-10',5,'visit_community'::text,'community'::text,1,15)
 ) as v(day,slot,key,kind,target,xp) where v.day=p_day
 union all
 select r.slot,r.key,r.kind,r.target,r.xp from public.betv_xp_daily_before_dec10_refresh(p_day) r
 where p_day<>date '2026-12-10'
 order by slot
$$;
revoke all on function public.betv_xp_daily(date) from public,anon,authenticated;
select pg_notify('pgrst','reload schema');
