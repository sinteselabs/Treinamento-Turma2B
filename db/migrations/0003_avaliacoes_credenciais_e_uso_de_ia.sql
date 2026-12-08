-- Credencial do Google, avaliações, respostas e uso de IA (docs/data-model.md).
create table credenciais_google (
  estabelecimento_id uuid primary key references estabelecimentos (id) on delete cascade,
  -- Só o texto cifrado pela aplicação (src/data/cifra.ts) é aceito.
  -- Formato v1.<kid>.<iv>.<tag>.<dados>, em base64url: o kid (1 a 32 caracteres)
  -- identifica a chave (D-010), o iv tem 12 bytes, a tag 16 e os dados não são vazios.
  segredo_cifrado text not null check (
    segredo_cifrado ~ '^v1\.[A-Za-z0-9_-]{1,32}\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]+$'
  ),
  atualizada_em timestamptz not null default now()
);

-- Não há campo para o e-mail do autor: ele é descartado (D-005).
create table avaliacoes (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references estabelecimentos (id) on delete cascade,
  id_google text not null,
  estrelas smallint not null check (estrelas between 1 and 5),
  texto text,
  nome_autor text,
  data timestamptz not null,
  situacao text not null default 'pendente'
    check (situacao in ('antiga', 'pendente', 'respondida')),
  unique (estabelecimento_id, id_google)
);
create index avaliacoes_por_data on avaliacoes (estabelecimento_id, data);

create table respostas (
  id uuid primary key default gen_random_uuid(),
  avaliacao_id uuid not null unique references avaliacoes (id) on delete cascade,
  texto text not null,
  tom_de_voz_id uuid not null references tons_de_voz (id),
  situacao text not null default 'gerada'
    check (situacao in ('gerada', 'publicada', 'falha')),
  criada_em timestamptz not null default now()
);

-- Um registro por mês, para a aplicação toda.
create table uso_ia (
  mes date primary key check (extract(day from mes) = 1),
  custo numeric(12, 6) not null default 0 check (custo >= 0)
);

alter table credenciais_google enable row level security;
alter table avaliacoes enable row level security;
alter table respostas enable row level security;
alter table uso_ia enable row level security;
