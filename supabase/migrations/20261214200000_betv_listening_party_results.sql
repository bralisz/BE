-- Totais públicos da enquete (somente a contagem por opção, sem identificar quem votou).
create or replace function public.betv_listening_party_results(p_poll_id text)
returns table(option_id text, votes bigint)
language sql stable security definer set search_path='' as $$
 select v.option_id, count(*) from public.betv_listening_party_votes v
 where v.poll_id=p_poll_id group by v.option_id
$$;
revoke all on function public.betv_listening_party_results(text) from public;
grant execute on function public.betv_listening_party_results(text) to anon,authenticated;
select pg_notify('pgrst','reload schema');
