import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  AcessoNegado as SemAcesso,
  exigirAcesso,
} from "../../src/access/exigirAcesso";
import { exigirUsuario } from "../../src/auth/sessao";
import { estabelecimentosDoUsuario } from "../../src/auth/usuarios";
import { banco } from "../../src/data/banco";
import { enderecoDaTela } from "../../src/establishments/reconexao";
import {
  AcessoNegado,
  Botao,
  Estrutura,
  MensagemDeErro,
  MensagemDeVazio,
  ROTAS,
  SeletorDeEstabelecimento,
} from "../../src/ui";
import { sair } from "../entrar/acoes";
import { Esqueleto } from "./Esqueleto";
import { Filtro } from "./Filtro";
import { dataEHora } from "./formato";
import { Metricas } from "./Metricas";
import { lerPeriodo, type Parametros } from "./periodo";
import estilos from "./painel.module.css";

export const metadata: Metadata = { title: "Painel · Mesa10" };

/** "Painel de métricas" (UC-03, docs/wireframes.md), para o root e o convidado. */
export default async function Painel({
  searchParams,
}: {
  searchParams: Promise<Parametros>;
}) {
  const usuario = await exigirUsuario();
  const lojas = await estabelecimentosDoUsuario(banco(), usuario.id);
  if (lojas.length === 0) redirect(ROTAS.registrarEstabelecimento);

  const parametros = await searchParams;
  const pedido = parametros.estabelecimento ?? lojas[0].id;
  const id = typeof pedido === "string" ? pedido.toLowerCase() : "";
  // Só a falta de acesso vira "Acesso negado"; outro erro (banco fora) vai à tela de erro.
  const permitido = await exigirAcesso(
    banco(),
    usuario.id,
    id,
    "convidado",
  ).then(
    () => true,
    (erro) => {
      if (erro instanceof SemAcesso) return false;
      throw erro;
    },
  );
  const atual = permitido ? lojas.find((l) => l.id === id) : undefined;

  if (!atual)
    return (
      <Estrutura
        estabelecimentos={lojas}
        papel={lojas[0].papel}
        paginaAtual={ROTAS.painel}
        acaoSair={sair}
      >
        <AcessoNegado
          motivo="Você não tem acesso a este estabelecimento."
          voltarPara={`${ROTAS.painel}?estabelecimento=${lojas[0].id}`}
          textoVoltar="Voltar ao Painel"
        />
        {/* Com um estabelecimento só, o topo não tem seletor: ele vem aqui. */}
        {lojas.length === 1 && (
          <form method="get" className={estilos.filtro}>
            <SeletorDeEstabelecimento estabelecimentos={lojas} />
            <div>
              <Botao type="submit">Abrir</Botao>
            </div>
          </form>
        )}
      </Estrutura>
    );

  const { rows } = await banco().query(
    "select ultima_atualizacao as ultima from estabelecimentos where id = $1",
    [atual.id],
  );
  const ultima: Date | null = rows[0]?.ultima ?? null;
  const agora = new Date();
  const { escolha, de, ate, periodo, erro } = lerPeriodo(parametros, agora);

  return (
    <Estrutura
      estabelecimentos={lojas}
      estabelecimentoAtual={atual.id}
      papel={atual.papel}
      paginaAtual={ROTAS.painel}
      acaoSair={sair}
    >
      <h1>Painel de métricas</h1>
      <p className={estilos.suave}>
        {ultima ? (
          <>
            Última atualização das avaliações:{" "}
            <time dateTime={ultima.toISOString()}>{dataEHora(ultima)}</time>
          </>
        ) : (
          "As avaliações ainda não foram atualizadas."
        )}
      </p>
      {atual.situacao === "desconectado" && atual.papel === "root" && (
        <MensagemDeErro>
          O Google recusou o acesso a {atual.nome}: as avaliações novas não
          chegam até você reconectar.{" "}
          <a href={enderecoDaTela({ reconectar: atual.id })}>
            Reconectar {atual.nome}
          </a>
        </MensagemDeErro>
      )}
      <Filtro
        estabelecimentoId={atual.id}
        escolha={escolha}
        de={de}
        ate={ate}
        erro={erro}
      />
      {periodo ? (
        // A chave faz o espaço reservado voltar a cada troca; o filtro continua na tela.
        <Suspense
          key={`${atual.id}|${periodo.de}|${periodo.ate}`}
          fallback={<Esqueleto />}
        >
          <Metricas
            usuarioId={usuario.id}
            estabelecimentoId={atual.id}
            periodo={periodo}
            agora={agora}
          />
        </Suspense>
      ) : (
        <MensagemDeVazio titulo="Corrija o período para ver as métricas." />
      )}
    </Estrutura>
  );
}
