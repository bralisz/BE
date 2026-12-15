-- Public aggregate counts for Listening Party voting results. No voter identity is exposed.
create or replace function public.betv_listening_party_vote_counts(p_poll_id text)
returns jsonb
language sql
stable
security definer
set search_path=''
as $$
 select coalesce(jsonb_object_agg(v.option_id, v.total), '{}'::jsonb)
 from (
   select option_id, count(*)::integer as total
   from public.betv_listening_party_votes
   where poll_id = p_poll_id
   group by option_id
 ) v;
$$;
revoke all on function public.betv_listening_party_vote_counts(text) from public;
grant execute on function public.betv_listening_party_vote_counts(text) to anon, authenticated;
select pg_notify('pgrst','reload schema');
