-- Usuários, tons de voz, estabelecimentos, acessos e convites (docs/data-model.md).
create table usuarios (
  -- É o id do usuário no Supabase Auth, sem chave estrangeira (D-009).
  id uuid primary key,
  nome text not null check (nome ~ '\S'),
  email text not null check (email ~ '\S'),
  criado_em timestamptz not null default now()
);
-- O e-mail é único sem diferenciar maiúsculas de minúsculas.
create unique index usuarios_email_unico on usuarios (lower(email));

create table tons_de_voz (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (nome ~ '\S'),
  instrucao text not null check (instrucao ~ '\S'),
  padrao boolean not null default false
);
create unique index tons_de_voz_um_padrao on tons_de_voz (padrao) where padrao;

create table estabelecimentos (
  id uuid primary key default gen_random_uuid(),
  perfil_google text not null unique,
  nome text not null,
  tom_de_voz_id uuid not null references tons_de_voz (id),
  situacao text not null default 'conectado'
    check (situacao in ('conectado', 'desconectado')),
  criado_em timestamptz not null default now()
);

create table acessos (
  usuario_id uuid not null references usuarios (id) on delete cascade,
  estabelecimento_id uuid not null references estabelecimentos (id) on delete cascade,
  papel text not null check (papel in ('root', 'convidado')),
  criado_em timestamptz not null default now(),
  primary key (usuario_id, estabelecimento_id)
);
create unique index acessos_um_root on acessos (estabelecimento_id) where papel = 'root';
create index acessos_por_estabelecimento on acessos (estabelecimento_id);

-- Um estabelecimento não pode ficar sem root (D-008). A conferência é feita no
-- fim da transação: apagar o estabelecimento leva o root junto sem erro.
create function exigir_root_restante() returns trigger
language plpgsql set search_path from current as $$
begin
  if exists (select 1 from estabelecimentos where id = old.estabelecimento_id)
     and not exists (
       select 1 from acessos
       where estabelecimento_id = old.estabelecimento_id and papel = 'root'
     )
  then
    raise exception 'O estabelecimento não pode ficar sem root.'
      using errcode = 'check_violation', constraint = 'acessos_root_obrigatorio';
  end if;
  return null;
end;
$$;

create constraint trigger acessos_root_obrigatorio
  after update or delete on acessos
  deferrable initially deferred
  for each row when (old.papel = 'root')
  execute function exigir_root_restante();

create table convites (
  id uuid primary key default gen_random_uuid(),
  estabelecimento_id uuid not null references estabelecimentos (id) on delete cascade,
  email text not null check (email ~ '\S'),
  situacao text not null default 'pendente'
    check (situacao in ('pendente', 'aceito', 'expirado')),
  criado_em timestamptz not null default now()
);
create index convites_por_estabelecimento on convites (estabelecimento_id);
-- Um só convite pendente por estabelecimento e e-mail, sem diferenciar caixa (D-011).
create unique index convites_um_pendente
  on convites (estabelecimento_id, lower(email)) where situacao = 'pendente';

-- Segunda barreira no Supabase: sem política, a Data API não lê nada.
alter table usuarios enable row level security;
alter table tons_de_voz enable row level security;
alter table estabelecimentos enable row level security;
alter table acessos enable row level security;
alter table convites enable row level security;
alter table if exists schema_migrations enable row level security;
