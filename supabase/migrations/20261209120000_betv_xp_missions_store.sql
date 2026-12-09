-- BETV: XP, 5 missões diárias rotativas, loja de tags (tema Billie Eilish) e ranking de XP.
-- Rode este arquivo UMA vez no SQL Editor do Supabase (projeto be-tv) ou via `supabase db push`.
-- Nada aqui altera dados existentes: só cria tabelas/funções novas e libera 8 tags novas.

-- ---------------------------------------------------------------------------
-- 1) Tags novas (desbloqueadas pela loja) liberadas na constraint de perfis
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists community_tags text[] not null default '{}'::text[];

alter table public.profiles drop constraint if exists profiles_community_tag_check;
alter table public.profiles add constraint profiles_community_tag_check check (
  community_tag = any(array[
    '','avocado','eyelash','blohsh','billie_fan','boaf','happier_than_ever',
    'ocean_eyes','bellyache','bad_guy','lovely','lunch','chihiro','what_was_i_made_for','lamour_de_ma_vie'
  ]::text[])
);
alter table public.profiles drop constraint if exists profiles_community_tags_check;
alter table public.profiles add constraint profiles_community_tags_check check (
  community_tags <@ array[
    'avocado','eyelash','blohsh','billie_fan','boaf','happier_than_ever',
    'ocean_eyes','bellyache','bad_guy','lovely','lunch','chihiro','what_was_i_made_for','lamour_de_ma_vie'
  ]::text[]
  and array_position(community_tags,''::text) is null
);

create or replace function public.set_my_community_tag(p_tag text)
returns text language plpgsql security definer set search_path='' as $$
declare
  v_uid uuid := auth.uid();
  v_tag text := lower(trim(coalesce(p_tag,'')));
  v_owned text[];
begin
  if v_uid is null then
    raise exception 'authentication_required' using errcode='42501';
  end if;
  if v_tag not in (
    '','avocado','eyelash','blohsh','billie_fan','boaf','happier_than_ever',
    'ocean_eyes','bellyache','bad_guy','lovely','lunch','chihiro','what_was_i_made_for','lamour_de_ma_vie'
  ) then
    raise exception 'invalid_community_tag' using errcode='22023';
  end if;
  select coalesce(community_tags,'{}'::text[]) into v_owned
    from public.profiles where id=v_uid;
  if not found then raise exception 'profile_not_found' using errcode='P0002'; end if;
  if v_tag<>'' and not (v_tag=any(v_owned)) then
    raise exception 'tag_not_owned' using errcode='42501';
  end if;
  update public.profiles set community_tag=v_tag,updated_at=clock_timestamp()
    where id=v_uid;
  return v_tag;
end;
$$;
revoke all on function public.set_my_community_tag(text) from public,anon;
grant execute on function public.set_my_community_tag(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2) Tabelas (acesso somente via funções SECURITY DEFINER abaixo)
-- ---------------------------------------------------------------------------
create table if not exists public.betv_xp_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  active_days integer not null default 0 check (active_days >= 0),
  streak integer not null default 0 check (streak >= 0),
  best_streak integer not null default 0 check (best_streak >= 0),
  last_active_day date,
  updated_at timestamptz not null default now()
);
create index if not exists betv_xp_wallets_rank_idx on public.betv_xp_wallets (xp desc, updated_at asc);

create table if not exists public.betv_xp_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('play','view','save','community','ranking','store','share')),
  ref text not null default '',
  created_at timestamptz not null default now(),
  primary key (user_id, day, kind, ref)
);

create table if not exists public.betv_xp_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  mission_key text not null,
  xp integer not null check (xp >= 0),
  created_at timestamptz not null default now(),
  primary key (user_id, day, mission_key)
);

create table if not exists public.betv_xp_missions (
  key text primary key,
  slot integer not null check (slot between 1 and 5),
  kind text not null,
  target integer not null check (target >= 1),
  xp integer not null check (xp >= 0),
  active boolean not null default true
);

create table if not exists public.betv_xp_tags (
  tag text primary key,
  xp_required integer not null check (xp_required >= 0),
  days_required integer not null check (days_required >= 0),
  sort_order integer not null default 0
);

alter table public.betv_xp_wallets enable row level security;
alter table public.betv_xp_events enable row level security;
alter table public.betv_xp_claims enable row level security;
alter table public.betv_xp_missions enable row level security;
alter table public.betv_xp_tags enable row level security;
revoke all on public.betv_xp_wallets, public.betv_xp_events, public.betv_xp_claims,
  public.betv_xp_missions, public.betv_xp_tags from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3) Catálogo: 5 slots x 4 missões. Cada slot troca de missão TODO dia.
-- ---------------------------------------------------------------------------
insert into public.betv_xp_missions (key, slot, kind, target, xp) values
  ('play_1',1,'play',1,15), ('play_2',1,'play',2,30), ('play_3',1,'play',3,45), ('play_4',1,'play',4,60),
  ('view_3',2,'view',3,20), ('save_1',2,'save',1,25), ('view_6',2,'view',6,35), ('save_2',2,'save',2,45),
  ('comment_1',3,'comment',1,35), ('comment_like_2',3,'comment_like',2,25),
  ('comment_2',3,'comment',2,60), ('comment_like_4',3,'comment_like',4,40),
  ('profile_like_1',4,'profile_like',1,30), ('follow_1',4,'follow',1,30),
  ('profile_like_2',4,'profile_like',2,50), ('follow_2',4,'follow',2,55),
  ('visit_community',5,'community',1,15), ('visit_ranking',5,'ranking',1,15),
  ('visit_store',5,'store',1,15), ('share_profile',5,'share',1,35)
on conflict (key) do update set slot=excluded.slot, kind=excluded.kind, target=excluded.target, xp=excluded.xp;

-- Cada tag pede XP e também dias ativos (dias em que a pessoa concluiu missões),
-- então ninguém desbloqueia tudo em uma maratona de um dia: é preciso voltar ao site.
insert into public.betv_xp_tags (tag, xp_required, days_required, sort_order) values
  ('ocean_eyes',250,2,1),
  ('bellyache',700,4,2),
  ('bad_guy',1500,7,3),
  ('lovely',2600,11,4),
  ('lunch',4000,16,5),
  ('chihiro',5800,22,6),
  ('what_was_i_made_for',8000,30,7),
  ('lamour_de_ma_vie',11000,40,8)
on conflict (tag) do update set xp_required=excluded.xp_required, days_required=excluded.days_required, sort_order=excluded.sort_order;

-- ---------------------------------------------------------------------------
-- 4) Funções internas (sem acesso direto do navegador)
-- ---------------------------------------------------------------------------
create or replace function public.betv_xp_today()
returns date language sql stable set search_path='' as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;

create or replace function public.betv_xp_level(p_xp integer)
returns integer language sql immutable set search_path='' as $$
  select floor((1 + sqrt(1 + 0.08 * greatest(coalesce(p_xp,0),0))) / 2)::integer
$$;

create or replace function public.betv_xp_perm(p_slot integer, p_cycle integer)
returns text[] language sql stable set search_path='' as $$
  select coalesce(array_agg(m.key order by md5(m.key || ':' || p_cycle::text || ':' || p_slot::text), m.key), '{}'::text[])
  from public.betv_xp_missions m where m.slot = p_slot and m.active
$$;

-- Percorre as missões do slot em ordem embaralhada por ciclo. Dois dias seguidos
-- nunca repetem a mesma missão no mesmo slot (inclusive na virada de ciclo).
create or replace function public.betv_xp_slot_pick(p_slot integer, p_ord integer)
returns text language plpgsql stable set search_path='' as $$
declare
  v_n integer;
  v_cycle integer;
  v_pos integer;
  v_cur text[];
  v_prev text[];
  v_tmp text;
begin
  select count(*) into v_n from public.betv_xp_missions where slot = p_slot and active;
  if v_n = 0 then return null; end if;
  v_cycle := floor(p_ord::numeric / v_n)::integer;
  v_pos := p_ord - v_cycle * v_n;
  v_cur := public.betv_xp_perm(p_slot, v_cycle);
  if v_n >= 3 then
    v_prev := public.betv_xp_perm(p_slot, v_cycle - 1);
    if v_prev[v_n] = v_cur[1] then
      v_tmp := v_cur[1]; v_cur[1] := v_cur[2]; v_cur[2] := v_tmp;
    end if;
  end if;
  return v_cur[v_pos + 1];
end;
$$;

create or replace function public.betv_xp_daily(p_day date)
returns table(slot integer, key text, kind text, target integer, xp integer)
language sql stable set search_path='' as $$
  select s.slot, m.key, m.kind, m.target, m.xp
  from generate_series(1,5) as s(slot)
  cross join lateral (select public.betv_xp_slot_pick(s.slot, (p_day - date '2026-01-01')) as picked) k
  join public.betv_xp_missions m on m.key = k.picked
  order by s.slot
$$;

revoke all on function public.betv_xp_today() from public, anon, authenticated;
revoke all on function public.betv_xp_level(integer) from public, anon, authenticated;
revoke all on function public.betv_xp_perm(integer, integer) from public, anon, authenticated;
revoke all on function public.betv_xp_slot_pick(integer, integer) from public, anon, authenticated;
revoke all on function public.betv_xp_daily(date) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5) Registro de ações feitas no site (assistir, explorar, favoritar, visitar...)
--    Comentários, curtidas e follows são lidos direto das tabelas reais.
-- ---------------------------------------------------------------------------
create or replace function public.betv_xp_report(p_kind text, p_ref text default '')
returns boolean language plpgsql security definer set search_path='' as $$
declare
  v_uid uuid := auth.uid();
  v_day date := public.betv_xp_today();
  v_kind text := lower(btrim(coalesce(p_kind,'')));
  v_ref text := left(btrim(coalesce(p_ref,'')), 128);
  v_count integer;
begin
  if v_uid is null then return false; end if;
  if v_kind not in ('play','view','save','community','ranking','store','share') then return false; end if;
  if v_kind in ('community','ranking','store','share') then v_ref := ''; end if;
  if v_kind in ('play','view','save') and v_ref = '' then return false; end if;
  select count(*) into v_count from public.betv_xp_events where user_id = v_uid and day = v_day;
  if v_count >= 60 then return false; end if;
  insert into public.betv_xp_events (user_id, day, kind, ref) values (v_uid, v_day, v_kind, v_ref)
    on conflict do nothing;
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6) Sincroniza progresso, concede XP automaticamente e devolve o estado completo
-- ---------------------------------------------------------------------------
create or replace function public.betv_xp_sync()
returns jsonb language plpgsql security definer set search_path='' as $$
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
  if v_uid is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;
  select p.banned, coalesce(p.community_tags,'{}'::text[]), coalesce(p.community_tag,'')
    into v_banned, v_owned, v_active_tag
    from public.profiles p where p.id = v_uid;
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
    ) order by t.sort_order), '[]'::jsonb)
    into v_tags from public.betv_xp_tags t;

  return jsonb_build_object(
    'day', v_day,
    'xp', v_xp,
    'level', public.betv_xp_level(v_xp),
    'streak', case when v_last is not null and v_last >= v_day - 1 then v_streak else 0 end,
    'bestStreak', v_best,
    'activeDays', v_active_days,
    'missions', v_missions,
    'bonus', jsonb_build_object('xp', v_bonus_xp, 'done', v_bonus_done),
    'completed', v_done,
    'new', v_new,
    'tags', v_tags,
    'activeTag', v_active_tag,
    'secondsToReset', greatest(0, extract(epoch from (v_to - now()))::integer)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 7) Loja: desbloqueia a tag quando XP e dias ativos são atingidos
-- ---------------------------------------------------------------------------
create or replace function public.betv_xp_unlock_tag(p_tag text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  v_uid uuid := auth.uid();
  v_tag text := lower(btrim(coalesce(p_tag,'')));
  v_req record;
  v_xp integer;
  v_days integer;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  select * into v_req from public.betv_xp_tags where tag = v_tag;
  if not found then raise exception 'invalid_tag' using errcode = '22023'; end if;
  select w.xp, w.active_days into v_xp, v_days from public.betv_xp_wallets w where w.user_id = v_uid;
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

-- ---------------------------------------------------------------------------
-- 8) Ranking de XP (mesma regra de privacidade do ranking de perfis em destaque)
-- ---------------------------------------------------------------------------
create or replace function public.get_betv_xp_ranking(p_limit integer default 50)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  v_uid uuid := auth.uid();
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  v_visible boolean := true;
  v_result jsonb;
begin
  if v_uid is not null then
    select coalesce(up.data->'communityRankingsPublic', 'true'::jsonb) <> 'false'::jsonb
      into v_visible
      from public.profiles p left join public.user_preferences up on up.user_id = p.id
      where p.id = v_uid;
    v_visible := coalesce(v_visible, true);
  end if;

  with ranked as (
    select
      w.user_id,
      row_number() over (order by w.xp desc, w.updated_at asc, w.user_id) as pos,
      jsonb_build_object(
        'position', row_number() over (order by w.xp desc, w.updated_at asc, w.user_id),
        'username', p.username::text,
        'displayName', p.display_name,
        'avatarUrl', p.avatar_url,
        'bannerUrl', p.banner_url,
        'avatarBorderColor', case when coalesce(up.data->>'profileAvatarBorderColor','') ~ '^#[0-9A-Fa-f]{6}$'
          then upper(up.data->>'profileAvatarBorderColor') else '' end,
        'communityTag', coalesce(p.community_tag,''),
        'xp', w.xp,
        'level', public.betv_xp_level(w.xp)
      ) as j
    from public.betv_xp_wallets w
    join public.profiles p on p.id = w.user_id
    left join public.user_preferences up on up.user_id = w.user_id
    where w.xp > 0
      and p.banned is false
      and nullif(btrim(p.username::text), '') is not null
      and coalesce(up.data->'communityRankingsPublic', 'true'::jsonb) <> 'false'::jsonb
  )
  select jsonb_build_object(
    'ranking', coalesce((select jsonb_agg(r.j order by r.pos) from ranked r where r.pos <= v_limit), '[]'::jsonb),
    'me', (select r.j from ranked r where r.user_id = v_uid),
    'visible', v_visible
  ) into v_result;
  return v_result;
end;
$$;

revoke all on function public.betv_xp_report(text, text) from public, anon;
revoke all on function public.betv_xp_sync() from public, anon;
revoke all on function public.betv_xp_unlock_tag(text) from public, anon;
revoke all on function public.get_betv_xp_ranking(integer) from public;
grant execute on function public.betv_xp_report(text, text) to authenticated;
grant execute on function public.betv_xp_sync() to authenticated;
grant execute on function public.betv_xp_unlock_tag(text) to authenticated;
grant execute on function public.get_betv_xp_ranking(integer) to anon, authenticated;

select pg_notify('pgrst', 'reload schema');
notify pgrst, 'reload schema';
