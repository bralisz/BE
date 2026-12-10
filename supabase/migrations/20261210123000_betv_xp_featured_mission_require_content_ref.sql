-- Exige referência válida também na missão de reprodução do vídeo em destaque.
CREATE OR REPLACE FUNCTION public.betv_xp_report(p_kind text, p_ref text, p_timezone text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_timezone text := coalesce(nullif(p_timezone,''),'America/Sao_Paulo');
  v_day date;
  v_kind text := lower(btrim(coalesce(p_kind,'')));
  v_ref text := left(btrim(coalesce(p_ref,'')), 128);
  v_count integer;
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name=v_timezone) then v_timezone := 'America/Sao_Paulo'; end if;
  v_day := public.betv_xp_today(v_timezone);
  if v_uid is null then return false; end if;
  if v_kind not in ('play','play_featured','view','save','community','ranking','store','share') then return false; end if;
  if v_kind in ('community','ranking','store','share') then v_ref := ''; end if;
  if v_kind in ('play','play_featured','view','save') and v_ref = '' then return false; end if;
  select count(*) into v_count from public.betv_xp_events where user_id = v_uid and day = v_day;
  if v_count >= 60 then return false; end if;
  insert into public.betv_xp_events (user_id, day, kind, ref) values (v_uid, v_day, v_kind, v_ref)
    on conflict do nothing;
  return true;
end;
$function$
;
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
  if v_kind in ('play','play_featured','view','save') and v_ref = '' then return false; end if;
  select count(*) into v_count from public.betv_xp_events where user_id = v_uid and day = v_day;
  if v_count >= 60 then return false; end if;
  insert into public.betv_xp_events (user_id, day, kind, ref) values (v_uid, v_day, v_kind, v_ref)
    on conflict do nothing;
  return true;
end;
$function$
;
select pg_notify('pgrst','reload schema');