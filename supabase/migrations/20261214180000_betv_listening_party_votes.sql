-- BETV Listening Party: one immutable vote per user and poll, with server-side XP award.
create table if not exists public.betv_listening_party_votes (
  poll_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  option_id text not null,
  created_at timestamptz not null default now(),
  primary key (poll_id,user_id)
);
alter table public.betv_listening_party_votes enable row level security;
revoke all on public.betv_listening_party_votes from public, anon, authenticated;
create or replace function public.betv_listening_party_vote(p_poll_id text,p_option_id text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_uid uuid:=auth.uid(); v_data jsonb; v_opts jsonb; v_reset timestamptz;
begin
 if v_uid is null then raise exception 'authentication_required' using errcode='42501'; end if;
 select ci.data into v_data from public.content_items ci
 where ci.collection='community_listening_party' and ci.id='active' limit 1;
 if v_data is null or coalesce(v_data->>'pollId','')<>coalesce(p_poll_id,'') then
   raise exception 'poll_not_active' using errcode='22023';
 end if;
 v_reset:=nullif(v_data->>'pollResetAt','')::timestamptz;
 if v_reset is not null and v_reset<=now() then raise exception 'poll_closed' using errcode='22023'; end if;
 v_opts:=v_data->'pollOptions';
 if jsonb_typeof(v_opts)<>'array' or not exists (
   select 1 from jsonb_array_elements_text(v_opts) with ordinality x(value,ord)
   where (x.ord-1)::text=p_option_id and length(trim(x.value))>0
 ) then raise exception 'invalid_option' using errcode='22023'; end if;
 insert into public.betv_listening_party_votes(poll_id,user_id,option_id)
 values(p_poll_id,v_uid,p_option_id);
 insert into public.betv_xp_wallets(user_id,xp) values(v_uid,100)
 on conflict(user_id) do update set xp=public.betv_xp_wallets.xp+100,updated_at=now();
 return jsonb_build_object('success',true,'xpAwarded',100);
exception when unique_violation then
 raise exception 'already_voted' using errcode='23505';
end;
$$;
revoke all on function public.betv_listening_party_vote(text,text) from public,anon;
grant execute on function public.betv_listening_party_vote(text,text) to authenticated;
select pg_notify('pgrst','reload schema');

create or replace function public.betv_listening_party_my_vote(p_poll_id text)
returns text language sql stable security definer set search_path='' as $$
 select v.option_id from public.betv_listening_party_votes v
 where v.poll_id=p_poll_id and v.user_id=auth.uid()
$$;
revoke all on function public.betv_listening_party_my_vote(text) from public,anon;
grant execute on function public.betv_listening_party_my_vote(text) to authenticated;
select pg_notify('pgrst','reload schema');
