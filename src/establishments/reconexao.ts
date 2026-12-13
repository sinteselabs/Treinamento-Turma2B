// Reconexão de um estabelecimento desconectado (02-02, #12). Usa o mesmo fluxo OAuth
// do registro; o estabelecimento pedido viaja num cookie durante a ida ao Google.
import { AcessoNegado, exigirAcesso } from "../access/exigirAcesso";
import { guardarCredencial } from "../data/credenciais";
import { ROTAS } from "../ui/menu";
import { idValido, type Banco } from "./conexao";

/** Cookie com o id do estabelecimento a reconectar. Mesmas opções do da conexão. */
export const COOKIE_DA_RECONEXAO = "mesa10_reconectar";

/** O id pedido para reconectar, normalizado; malformado vira null. */
export function alvoValido(id: unknown): string | null {
  return typeof id === "string" && idValido(id) ? id.toLowerCase() : null;
}

/** Endereço de "Registrar estabelecimento", com a reconexão e o erro, se houver. */
export function enderecoDaTela(p: { reconectar?: unknown; erro?: string }) {
  const q = new URLSearchParams();
  const alvo = alvoValido(p.reconectar);
  if (alvo) q.set("reconectar", alvo);
  if (p.erro) q.set("erro", p.erro);
  const busca = q.toString();
  return busca
    ? `${ROTAS.registrarEstabelecimento}?${busca}`
    : ROTAS.registrarEstabelecimento;
}

export type AlvoDaReconexao =
  | { situacao: "negado" }
  | { situacao: "conectado" | "desconectado"; id: string; nome: string };

/** O estabelecimento pedido para reconectar. Só o root o vê (D-008). */
export async function alvoDaReconexao(
  banco: Banco,
  usuarioId: string,
  id: unknown,
): Promise<AlvoDaReconexao> {
  const alvo = alvoValido(id);
  try {
    if (!alvo) throw new AcessoNegado();
    await exigirAcesso(banco, usuarioId, alvo, "root");
  } catch (erro) {
    if (erro instanceof AcessoNegado) return { situacao: "negado" };
    throw erro;
  }
  const { rows } = await banco.query(
    "select id, nome, situacao from estabelecimentos where id = $1",
    [alvo],
  );
  return rows[0] ?? { situacao: "negado" };
}

/** Os estabelecimentos desconectados de que o usuário é root, para oferecer a reconexão. */
export async function desconectadosDoUsuario(
  banco: Banco,
  usuarioId: string,
): Promise<{ id: string; nome: string }[]> {
  const { rows } = await banco.query(
    `select e.id, e.nome
       from acessos a join estabelecimentos e on e.id = a.estabelecimento_id
      where a.usuario_id = $1 and a.papel = 'root' and e.situacao = 'desconectado'
      order by e.nome, e.id`,
    [usuarioId],
  );
  return rows;
}

/**
 * Troca a credencial antiga pela nova e volta a situação a conectado. Corre dentro da
 * transação de quem chama: uma falha no meio desfaz as duas coisas.
 */
export async function reconectarNaTransacao(
  banco: Banco,
  p: {
    usuarioId: string;
    estabelecimentoId: string;
    renovacao: string;
    usuarioGoogle?: string | null;
  },
): Promise<void> {
  await exigirAcesso(banco, p.usuarioId, p.estabelecimentoId, "root");
  await guardarCredencial(banco, p.estabelecimentoId, p.renovacao);
  // A nova credencial é de quem reconectou (D-019). Sem o id dele, fica nulo e vale a
  // regra da conta Business (D-016): manter o antigo apontaria para outra pessoa.
  await banco.query(
    `update estabelecimentos set situacao = 'conectado', usuario_google = $2
      where id = $1`,
    [p.estabelecimentoId, p.usuarioGoogle ?? null],
  );
}
