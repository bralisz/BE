-- BETV XP: amplia o catálogo de missões para aumentar a variedade diária.
-- A função betv_xp_daily já faz uma rotação determinística por data usando
-- os catálogos ativos de cada slot; inserir novas opções amplia o ciclo sem
-- alterar XP, progresso, histórico ou recompensas já concedidas.

insert into public.betv_xp_missions (key, slot, kind, target, xp, active) values
  -- Assistir a diferentes quantidades de vídeos
  ('play_8', 1, 'play', 8, 100, true),
  ('play_10', 1, 'play', 10, 120, true),
  ('play_12', 1, 'play', 12, 140, true),

  -- Descobrir conteúdos e salvar favoritos
  ('view_10', 2, 'view', 10, 55, true),
  ('view_12', 2, 'view', 12, 65, true),
  ('save_5', 2, 'save', 5, 90, true),
  ('save_6', 2, 'save', 6, 105, true),
  ('save_7', 2, 'save', 7, 120, true),

  -- Participar das conversas nos vídeos
  ('comment_5', 3, 'comment', 5, 105, true),
  ('comment_7', 3, 'comment', 7, 130, true),
  ('comment_like_8', 3, 'comment_like', 8, 90, true),
  ('comment_like_10', 3, 'comment_like', 10, 110, true),

  -- Interagir com outros fãs
  ('profile_like_6', 4, 'profile_like', 6, 125, true),
  ('profile_like_8', 4, 'profile_like', 8, 150, true),
  ('follow_7', 4, 'follow', 7, 140, true),
  ('follow_8', 4, 'follow', 8, 155, true)
on conflict (key) do update set
  slot = excluded.slot,
  kind = excluded.kind,
  target = excluded.target,
  xp = excluded.xp,
  active = excluded.active;

-- Atualiza o schema cache sem mexer nas missões ou recompensas dos usuários.
select pg_notify('pgrst', 'reload schema');
