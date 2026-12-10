import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  AcessoNegado as PapelRecusado,
  exigirAcesso,
} from "../../src/access/exigirAcesso";
import { exigirUsuario } from "../../src/auth/sessao";
import { estabelecimentosDoUsuario } from "../../src/auth/usuarios";
import { banco } from "../../src/data/banco";
import { listarTons, tomDoEstabelecimento } from "../../src/establishments/tom";
import { AcessoNegado, Estrutura, ROTAS } from "../../src/ui";
import { sair } from "../entrar/acoes";
import { FormularioDeTom } from "./FormularioDeTom";
import estilos from "./tom.module.css";

export const metadata: Metadata = { title: "Tom da IA · Mesa10" };

/** "Tom da IA" (UC-05, docs/wireframes.md): só o root escolhe o tom. */
export default async function TomDaIa({
  searchParams,
}: {
  searchParams: Promise<{ [chave: string]: string | string[] | undefined }>;
}) {
  const usuario = await exigirUsuario();
  const lojas = await estabelecimentosDoUsuario(banco(), usuario.id);
  if (lojas.length === 0) redirect(ROTAS.registrarEstabelecimento);
  const pedido = (await searchParams).estabelecimento;
  const atual = lojas.find((l) => l.id === pedido) ?? lojas[0];

  // A tela confere o papel no banco, além de o menu esconder o item (FR-12).
  // Só a recusa de papel vira "Acesso negado"; outro erro (banco fora) vai à tela de erro.
  const root = await exigirAcesso(banco(), usuario.id, atual.id, "root").then(
    () => true,
    (erro) => {
      if (erro instanceof PapelRecusado) return false;
      throw erro;
    },
  );
  const [tons, tomAtual] = root
    ? await Promise.all([
        listarTons(banco()),
        tomDoEstabelecimento(banco(), atual.id),
      ])
    : [[], null];

  return (
    <Estrutura
      estabelecimentos={lojas}
      estabelecimentoAtual={atual.id}
      papel={atual.papel}
      paginaAtual={ROTAS.tomDaIa}
      acaoSair={sair}
    >
      {root && tomAtual ? (
        <>
          <h1>Tom da IA</h1>
          <p className={estilos.dica}>
            Escolha como a IA responde as avaliações de {atual.nome}.
          </p>
          <FormularioDeTom
            key={atual.id}
            estabelecimentoId={atual.id}
            tons={tons}
            tomAtual={tomAtual}
          />
        </>
      ) : (
        <AcessoNegado
          motivo="Só o responsável pelo estabelecimento escolhe o tom da IA."
          voltarPara={`${ROTAS.painel}?estabelecimento=${atual.id}`}
          textoVoltar="Voltar ao Painel"
        />
      )}
    </Estrutura>
  );
}
