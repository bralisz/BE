-- Mantém compatibilidade com os bundles antigos que chamam RPCs sem fuso horário.
CREATE OR REPLACE FUNCTION public.betv_xp_report(p_kind text, p_ref text DEFAULT ''::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_day date := public.betv_xp_today();
  v_kind text := lower(btrim(coalesce(p_kind,'')));
  v_ref text := left(btrim(coalesce(p_ref,'')), 128);
  v_count integer;
begin
  if v_uid is null then return false; end if;
  if v_kind not in ('play','play_featured','view','save','community','ranking','store','share') then return false; end if;
  if v_kind in ('community','ranking','store','share') then v_ref := ''; end if;
  if v_kind in ('play','view','save') and v_ref = '' then return false; end if;
  select count(*) into v_count from public.betv_xp_events where user_id = v_uid and day = v_day;
  if v_count >= 60 then return false; end if;
  insert into public.betv_xp_events (user_id, day, kind, ref) values (v_uid, v_day, v_kind, v_ref)
    on conflict do nothing;
  return true;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.betv_xp_sync()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_day date := public.betv_xp_today();
  v_from timestamptz := (public.betv_xp_today()::timestamp at time zone 'America/Sao_Paulo');
  v_to timestamptz := ((public.betv_xp_today() + 1)::timestamp at time zone 'America/Sao_Paulo');
  r record;
  v_prog integer;
  v_claimed boolean;
  v_rows integer;
  v_gain integer := 0;
  v_done integer := 0;
  v_missions jsonb := '[]'::jsonb;
  v_new jsonb := '[]'::jsonb;
  v_xp integer;
  v_active_days integer;
  v_streak integer;
  v_best integer;
  v_last date;
  v_bonus_xp integer;
  v_bonus_done boolean;
  v_owned text[];
  v_active_tag text;
  v_tags jsonb;
  v_banned boolean;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  select p.banned, coalesce(p.community_tags,'{}'::text[]), coalesce(p.community_tag,'')
    into v_banned, v_owned, v_active_tag from public.profiles p where p.id = v_uid;
  if not found then raise exception 'profile_not_found' using errcode = 'P0002'; end if;
  if coalesce(v_banned,false) then raise exception 'forbidden' using errcode = '42501'; end if;

  insert into public.betv_xp_wallets (user_id) values (v_uid) on conflict do nothing;
  select w.xp, w.active_days, w.streak, w.best_streak, w.last_active_day
    into v_xp, v_active_days, v_streak, v_best, v_last
    from public.betv_xp_wallets w where w.user_id = v_uid for update;

  for r in select * from public.betv_xp_daily(v_day) loop
    v_prog := case r.kind
      when 'comment' then (select count(*) from public.video_comments c where c.user_id = v_uid and c.created_at >= v_from and c.created_at < v_to)
      when 'comment_like' then (select count(*) from public.video_comment_likes l where l.user_id = v_uid and l.created_at >= v_from and l.created_at < v_to)
      when 'profile_like' then (select count(*) from public.profile_likes l where l.liker_id = v_uid and l.created_at >= v_from and l.created_at < v_to)
      when 'follow' then (select count(*) from public.profile_follows f where f.follower_id = v_uid and f.created_at >= v_from and f.created_at < v_to)
      when 'play_featured' then (select count(*) from public.betv_xp_events e where e.user_id = v_uid and e.day = v_day and e.kind = r.kind and e.ref = 'b007c6f9-899e-4968-bb1b-cb9b24e40ad0')
      else (select count(*) from public.betv_xp_events e where e.user_id = v_uid and e.day = v_day and e.kind = r.kind)
    end;

    v_claimed := exists (select 1 from public.betv_xp_claims c where c.user_id = v_uid and c.day = v_day and c.mission_key = r.key);
    if not v_claimed and v_prog >= r.target then
      insert into public.betv_xp_claims (user_id, day, mission_key, xp) values (v_uid, v_day, r.key, r.xp)
        on conflict do nothing;
      get diagnostics v_rows = row_count;
      v_claimed := true;
      if v_rows > 0 then
        v_gain := v_gain + r.xp;
        v_new := v_new || jsonb_build_array(jsonb_build_object('key', r.key, 'kind', r.kind, 'xp', r.xp));
        if v_last is distinct from v_day then
          v_streak := case when v_last = v_day - 1 then v_streak + 1 else 1 end;
          v_active_days := v_active_days + 1;
          v_best := greatest(v_best, v_streak);
          v_last := v_day;
        end if;
      end if;
    end if;
    if v_claimed then v_prog := r.target; v_done := v_done + 1; end if;
    v_missions := v_missions || jsonb_build_array(jsonb_build_object(
      'slot', r.slot, 'key', r.key, 'kind', r.kind, 'target', r.target,
      'progress', least(v_prog, r.target), 'xp', r.xp, 'done', v_claimed));
  end loop;

  v_bonus_xp := 50 + 5 * least(greatest(v_streak, 1), 10);
  v_bonus_done := exists (select 1 from public.betv_xp_claims c where c.user_id = v_uid and c.day = v_day and c.mission_key = 'daily_bonus');
  if not v_bonus_done and v_done >= 5 then
    insert into public.betv_xp_claims (user_id, day, mission_key, xp) values (v_uid, v_day, 'daily_bonus', v_bonus_xp)
      on conflict do nothing;
    get diagnostics v_rows = row_count;
    v_bonus_done := true;
    if v_rows > 0 then
      v_gain := v_gain + v_bonus_xp;
      v_new := v_new || jsonb_build_array(jsonb_build_object('key', 'daily_bonus', 'kind', 'bonus', 'xp', v_bonus_xp));
    end if;
  elsif v_bonus_done then
    select c.xp into v_bonus_xp from public.betv_xp_claims c
      where c.user_id = v_uid and c.day = v_day and c.mission_key = 'daily_bonus';
  end if;

  if v_gain > 0 or v_last is distinct from (select w.last_active_day from public.betv_xp_wallets w where w.user_id = v_uid) then
    update public.betv_xp_wallets
      set xp = xp + v_gain, active_days = v_active_days, streak = v_streak,
          best_streak = v_best, last_active_day = v_last, updated_at = now()
      where user_id = v_uid;
    v_xp := v_xp + v_gain;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'tag', t.tag, 'xp', t.xp_required, 'days', t.days_required, 'owned', t.tag = any(v_owned)
    ) order by t.sort_order), '[]'::jsonb) into v_tags from public.betv_xp_tags t;

  return jsonb_build_object(
    'day', v_day, 'xp', v_xp, 'level', public.betv_xp_level(v_xp),
    'streak', case when v_last is not null and v_last >= v_day - 1 then v_streak else 0 end,
    'bestStreak', v_best, 'activeDays', v_active_days,
    'missions', v_missions,
    'bonus', jsonb_build_object('xp', v_bonus_xp, 'done', v_bonus_done),
    'completed', v_done, 'new', v_new, 'tags', v_tags, 'activeTag', v_active_tag,
    'secondsToReset', greatest(0, extract(epoch from (v_to - now()))::integer)
  );
end;
$function$
;
select pg_notify('pgrst','reload schema');