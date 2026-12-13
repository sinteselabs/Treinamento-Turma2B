// Exclusão de estabelecimento (05-02, #25). Só o root exclui. A cascata do banco leva
// junto avaliações, respostas, credencial do Google, acessos e convites. Depois, a
// autorização dada ao Mesa10 é revogada no Google; se o Google falhar, a exclusão vale
// assim mesmo e a falha fica no log (o dono pode remover o acesso na conta Google).
// A revogação desfaz a autorização inteira do usuário Google com o Mesa10, não só deste
// token (D-016, #56): só é feita quando nenhum outro estabelecimento depende dela. Com o
// usuário Google conhecido (D-019), conta quem foi autorizado por ele, em qualquer conta
// Business; registros antigos, sem ele, seguem a conta Business do perfil.
import { AcessoNegado, exigirAcesso } from "../access/exigirAcesso";
import { lerCredencial } from "../data/credenciais";
import type { ClienteGoogle } from "../google/cliente";
import { ErroGoogle } from "../google/erros";
import { registrar } from "../google/redacao";
import type { Banco } from "../reviews/gravacao";

/** "accounts/123" de "accounts/123/locations/456"; null em formato desconhecido. */
export function contaGoogle(perfil: string): string | null {
  return /^(accounts\/[^/]+)\/locations\/[^/]+$/.exec(perfil)?.[1] ?? null;
}

export async function excluirEstabelecimento(
  banco: Banco,
  google: ClienteGoogle,
  usuarioId: string,
  estabelecimentoId: string,
): Promise<void> {
  await exigirAcesso(banco, usuarioId, estabelecimentoId, "root");
  const { rows } = await banco.query(
    "select perfil_google, usuario_google from estabelecimentos where id = $1",
    [estabelecimentoId],
  );
  const conta = rows[0] ? contaGoogle(rows[0].perfil_google) : null;
  const usuarioGoogle: string | null = rows[0]?.usuario_google ?? null;
  let renovacao: string | null = null;
  try {
    renovacao = await lerCredencial(banco, estabelecimentoId);
  } catch (erro) {
    // Sem a chave para decifrar não dá para revogar, mas a exclusão não pode travar.
    registrar("credencial ilegível na exclusão", {
      estabelecimento: estabelecimentoId,
      erro: erro instanceof Error ? erro.name : "desconhecido",
    });
  }
  // O papel é conferido de novo no mesmo comando que apaga.
  const { rowCount } = await banco.query(
    `delete from estabelecimentos e using acessos a
      where e.id = $1 and a.estabelecimento_id = e.id
        and a.usuario_id = $2 and a.papel = 'root'`,
    [estabelecimentoId, usuarioId],
  );
  if (!rowCount) throw new AcessoNegado();
  registrar("estabelecimento excluído", { estabelecimento: estabelecimentoId });
  if (!renovacao) return;
  const motivo = await motivoParaNaoRevogar(banco, conta, usuarioGoogle);
  if (motivo) {
    registrar("revogação no Google pulada", {
      estabelecimento: estabelecimentoId,
      motivo,
    });
    return;
  }
  try {
    await google.revogar(renovacao);
  } catch (erro) {
    registrar("revogação no Google falhou", {
      estabelecimento: estabelecimentoId,
      motivo: erro instanceof ErroGoogle ? erro.tipo : "desconhecido",
    });
  }
}

/**
 * Por que a autorização não pode ser revogada, ou null se pode. Um estabelecimento
 * restante do mesmo usuário Google depende dela (D-019). Um sem usuário conhecido, na
 * mesma conta Business, talvez dependa (D-016). Sem usuário nem conta, não dá para saber.
 */
async function motivoParaNaoRevogar(
  banco: Banco,
  conta: string | null,
  usuarioGoogle: string | null,
): Promise<string | null> {
  if (usuarioGoogle) {
    const { rowCount } = await banco.query(
      `select 1 from estabelecimentos
        where usuario_google = $1
           or (usuario_google is null and starts_with(perfil_google, $2))
        limit 1`,
      [usuarioGoogle, conta ? `${conta}/` : null],
    );
    return rowCount ? "usuario-google-com-outro-estabelecimento" : null;
  }
  if (!conta) return "conta-desconhecida";
  const { rowCount } = await banco.query(
    "select 1 from estabelecimentos where starts_with(perfil_google, $1) limit 1",
    [`${conta}/`],
  );
  return rowCount ? "conta-com-outro-estabelecimento" : null;
}
