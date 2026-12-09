-- Monthly rotation for the BETV XP tag store.
-- The current season remains active until 2027-01-11 00:00 in America/Sao_Paulo.
-- Four tags are featured per season; already unlocked tags are never removed.
create or replace function public.betv_xp_unlock_tag(p_tag text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  v_uid uuid := auth.uid();
  v_tag text := lower(btrim(coalesce(p_tag,'')));
  v_req record;
  v_xp integer;
  v_days integer;
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_month integer;
  v_cycle integer;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;

  select * into v_req from public.betv_xp_tags where tag = v_tag;
  if not found then raise exception 'invalid_tag' using errcode = '22023'; end if;

  -- Rotation baseline: 2026-12-11. The next season starts on each month's 11th.
  v_month := (extract(year from v_today)::integer - 2026) * 12
    + extract(month from v_today)::integer - 12;
  v_cycle := greatest(0, v_month - case when extract(day from v_today)::integer < 11 then 1 else 0 end);

  if mod((v_req.sort_order - 1 - mod(v_cycle, 8) + 8), 8) >= 4 then
    raise exception 'tag_not_in_current_rotation' using errcode = '42501';
  end if;

  select w.xp, w.active_days into v_xp, v_days
    from public.betv_xp_wallets w where w.user_id = v_uid;
  if not found or v_xp < v_req.xp_required or v_days < v_req.days_required then
    raise exception 'tag_locked' using errcode = '42501';
  end if;

  update public.profiles
    set community_tags = case
          when v_tag = any(coalesce(community_tags,'{}'::text[])) then coalesce(community_tags,'{}'::text[])
          else array_append(coalesce(community_tags,'{}'::text[]), v_tag) end,
        updated_at = clock_timestamp()
    where id = v_uid;
  if not found then raise exception 'profile_not_found' using errcode = 'P0002'; end if;
  return jsonb_build_object('tag', v_tag, 'owned', true);
end;
$$;

revoke all on function public.betv_xp_unlock_tag(text) from public, anon;
grant execute on function public.betv_xp_unlock_tag(text) to authenticated;
select pg_notify('pgrst','reload schema');
