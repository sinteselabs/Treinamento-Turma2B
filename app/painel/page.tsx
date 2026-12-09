import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { exigirUsuario } from "../../src/auth/sessao";
import { estabelecimentosDoUsuario } from "../../src/auth/usuarios";
import { banco } from "../../src/data/banco";
import { enderecoDaTela } from "../../src/establishments/reconexao";
import {
  Estrutura,
  MensagemDeErro,
  MensagemDeVazio,
  ROTAS,
} from "../../src/ui";
import { sair } from "../entrar/acoes";

export const metadata: Metadata = { title: "Painel · Mesa10" };

/** Painel. Por ora só a estrutura; as métricas chegam na 04-03. */
export default async function Painel({
  searchParams,
}: {
  searchParams: Promise<{ [chave: string]: string | string[] | undefined }>;
}) {
  const usuario = await exigirUsuario();
  const lojas = await estabelecimentosDoUsuario(banco(), usuario.id);
  if (lojas.length === 0) redirect(ROTAS.registrarEstabelecimento);

  const pedido = (await searchParams).estabelecimento;
  // Só abre um estabelecimento da lista do próprio usuário.
  const atual = lojas.find((l) => l.id === pedido) ?? lojas[0];

  return (
    <Estrutura
      estabelecimentos={lojas}
      estabelecimentoAtual={atual.id}
      papel={atual.papel}
      paginaAtual={ROTAS.painel}
      acaoSair={sair}
    >
      <h1>Painel</h1>
      <p>Olá, {usuario.nome}.</p>
      {atual.situacao === "desconectado" && atual.papel === "root" && (
        <MensagemDeErro>
          O Google recusou o acesso a {atual.nome}: as avaliações novas não
          chegam até você reconectar.{" "}
          <a href={enderecoDaTela({ reconectar: atual.id })}>
            Reconectar {atual.nome}
          </a>
        </MensagemDeErro>
      )}
      <MensagemDeVazio titulo="As métricas chegam em breve">
        O painel de {atual.nome} é construído na tarefa 04-03.
      </MensagemDeVazio>
    </Estrutura>
  );
}
