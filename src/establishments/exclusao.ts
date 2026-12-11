// Exclusão de estabelecimento (05-02, #25). Só o root exclui. A cascata do banco leva
// junto avaliações, respostas, credencial do Google, acessos e convites. Depois, a
// autorização dada ao Mesa10 é revogada no Google; se o Google falhar, a exclusão vale
// assim mesmo e a falha fica no log (o dono pode remover o acesso na conta Google).
import { AcessoNegado, exigirAcesso } from "../access/exigirAcesso";
import { lerCredencial } from "../data/credenciais";
import type { ClienteGoogle } from "../google/cliente";
import { ErroGoogle } from "../google/erros";
import { registrar } from "../google/redacao";
import type { Banco } from "../reviews/gravacao";

export async function excluirEstabelecimento(
  banco: Banco,
  google: ClienteGoogle,
  usuarioId: string,
  estabelecimentoId: string,
): Promise<void> {
  await exigirAcesso(banco, usuarioId, estabelecimentoId, "root");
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
  try {
    await google.revogar(renovacao);
  } catch (erro) {
    registrar("revogação no Google falhou", {
      estabelecimento: estabelecimentoId,
      motivo: erro instanceof ErroGoogle ? erro.tipo : "desconhecido",
    });
  }
}
