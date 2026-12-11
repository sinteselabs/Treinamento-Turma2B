import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AcessoNegado as PapelRecusado } from "../../src/access/exigirAcesso";
import { exigirUsuario } from "../../src/auth/sessao";
import { estabelecimentosDoUsuario } from "../../src/auth/usuarios";
import { banco } from "../../src/data/banco";
import { listarConvites } from "../../src/invites/convites";
import { AcessoNegado, Estrutura, ROTAS } from "../../src/ui";
import { sair } from "../entrar/acoes";
import { Convidados } from "./Convidados";
import estilos from "./convites.module.css";

export const metadata: Metadata = { title: "Convites · Mesa10" };

/** "Convites" (UC-06, docs/wireframes.md): só o root convida e acompanha. */
export default async function Convites({
  searchParams,
}: {
  searchParams: Promise<{ [chave: string]: string | string[] | undefined }>;
}) {
  const usuario = await exigirUsuario();
  const lojas = await estabelecimentosDoUsuario(banco(), usuario.id);
  if (lojas.length === 0) redirect(ROTAS.registrarEstabelecimento);
  const pedido = (await searchParams).estabelecimento;
  const atual = lojas.find((l) => l.id === pedido) ?? lojas[0];

  // listarConvites confere o papel no banco, além de o menu esconder o item (FR-12).
  const convites = await listarConvites(banco(), usuario.id, atual.id).catch(
    (erro) => {
      if (erro instanceof PapelRecusado) return null;
      throw erro;
    },
  );

  return (
    <Estrutura
      estabelecimentos={lojas}
      estabelecimentoAtual={atual.id}
      papel={atual.papel}
      paginaAtual={ROTAS.convites}
      acaoSair={sair}
    >
      {convites ? (
        <>
          <h1>Convidar para ver as métricas</h1>
          <p className={estilos.dica}>
            A pessoa convidada vê só o Painel de {atual.nome}.
          </p>
          <Convidados
            key={atual.id}
            estabelecimentoId={atual.id}
            // O id é o código do link: não vai ao navegador.
            convites={convites.map(({ email, situacao }) => ({
              email,
              situacao,
            }))}
          />
        </>
      ) : (
        <AcessoNegado
          motivo="Só o responsável pelo estabelecimento convida usuários."
          voltarPara={`${ROTAS.painel}?estabelecimento=${atual.id}`}
          textoVoltar="Voltar ao Painel"
        />
      )}
    </Estrutura>
  );
}
