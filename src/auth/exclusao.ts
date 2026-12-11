// Exclusão da própria conta (05-02, #25): apaga nome e e-mail (usuarios), os acessos e as
// conexões pendentes com o Google (pela cascata) e os convites endereçados ao e-mail da
// pessoa, num só comando. Enquanto ela for root de algum estabelecimento, a exclusão é
// recusada (D-008; o destino desses estabelecimentos é o ponto 13, do cliente): primeiro
// ela exclui os estabelecimentos. O registro no Supabase Auth não é apagado (D-015).
import { registrar } from "./registro";
import type { Banco } from "./usuarios";

export type ResultadoDaExclusaoDeConta =
  { ok: true } | { ok: false; motivo: "root"; estabelecimentos: string[] };

async function ondeERoot(banco: Banco, usuarioId: string): Promise<string[]> {
  const { rows } = await banco.query(
    `select e.nome from acessos a join estabelecimentos e on e.id = a.estabelecimento_id
      where a.usuario_id = $1 and a.papel = 'root' order by e.nome`,
    [usuarioId],
  );
  return rows.map((r) => r.nome);
}

export async function excluirConta(
  banco: Banco,
  usuarioId: string,
): Promise<ResultadoDaExclusaoDeConta> {
  const recusa = (estabelecimentos: string[]) =>
    ({ ok: false, motivo: "root", estabelecimentos }) as const;
  const raizes = await ondeERoot(banco, usuarioId);
  if (raizes.length > 0) return recusa(raizes);
  try {
    // A conferência de root se repete no comando; o gatilho de D-008 é a última barreira.
    const { rowCount } = await banco.query(
      `with u as (
         select id, lower(email) as email from usuarios
          where id = $1 and not exists (
            select 1 from acessos where usuario_id = $1 and papel = 'root')),
       c as (delete from convites where lower(email) = (select email from u))
       delete from usuarios where id = (select id from u)`,
      [usuarioId],
    );
    // Virou root no meio do caminho: nada foi apagado.
    if (!rowCount) {
      const agora = await ondeERoot(banco, usuarioId);
      if (agora.length > 0) return recusa(agora);
    }
  } catch (erro) {
    const restricao = (erro as { constraint?: string }).constraint;
    if (restricao === "acessos_root_obrigatorio")
      return recusa(await ondeERoot(banco, usuarioId));
    throw erro;
  }
  registrar("conta excluída");
  return { ok: true };
}
