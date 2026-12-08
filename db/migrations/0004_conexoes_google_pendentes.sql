-- Conexão com o Google em andamento (02-02, D-013): guarda o `state` do OAuth (só o
-- hash) e, depois do retorno do Google, os tokens cifrados, até o dono escolher o
-- perfil. Vale 10 minutos e é usada uma única vez.
create table conexoes_google_pendentes (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references usuarios (id) on delete cascade,
  -- SHA-256 do state, em hexadecimal. O state em claro nunca é gravado.
  state_hash text not null unique check (state_hash ~ '^[0-9a-f]{64}$'),
  -- Preenchido no retorno do Google e apagado ao usar. Mesmo formato de
  -- credenciais_google.segredo_cifrado (src/data/cifra.ts, D-010).
  tokens_cifrados text check (
    tokens_cifrados ~ '^v1\.[A-Za-z0-9_-]{1,32}\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]+$'
  ),
  criada_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '10 minutes',
  usada_em timestamptz,
  check (expira_em > criada_em),
  -- Uma conexão usada não guarda mais tokens.
  check (usada_em is null or tokens_cifrados is null)
);
create index conexoes_google_pendentes_por_expiracao
  on conexoes_google_pendentes (expira_em);
create index conexoes_google_pendentes_por_usuario
  on conexoes_google_pendentes (usuario_id);

-- Segunda barreira no Supabase: sem política, a Data API não lê nada.
alter table conexoes_google_pendentes enable row level security;
