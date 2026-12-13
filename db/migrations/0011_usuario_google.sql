-- Id do usuário Google que autorizou o acesso ao estabelecimento (D-019, #56): o `sub`
-- do OpenID, sem e-mail nem nome. A autorização do OAuth é por usuário Google, então é
-- ele, e não a conta Business do perfil, que decide se a revogação atinge outro local.
-- Nulo nos estabelecimentos registrados antes desta migração: valem as regras da D-016.
alter table estabelecimentos
  add column usuario_google text check (usuario_google ~ '^[A-Za-z0-9_-]{1,255}$');
create index estabelecimentos_por_usuario_google
  on estabelecimentos (usuario_google) where usuario_google is not null;
