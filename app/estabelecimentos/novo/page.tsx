import type { Metadata } from "next";
import { cookies } from "next/headers";
import { exigirUsuario } from "../../../src/auth/sessao";
import { estabelecimentosDoUsuario } from "../../../src/auth/usuarios";
import { banco } from "../../../src/data/banco";
import {
  COOKIE_DA_CONEXAO,
  perfisDaConexao,
} from "../../../src/establishments/conexao";
import {
  MENSAGENS,
  mensagemDoMotivo,
} from "../../../src/establishments/mensagens";
import { clienteGoogle } from "../../../src/google/escolher";
import {
  EscolhaUnica,
  Estrutura,
  MensagemDeErro,
  ROTAS,
} from "../../../src/ui";
import { sair } from "../../entrar/acoes";
import { conectarComGoogle, registrarPerfil } from "./acoes";
import { BotaoDeEnvio } from "./BotaoDeEnvio";
import estilos from "./novo.module.css";

export const metadata: Metadata = {
  title: "Registrar estabelecimento · Mesa10",
};

/**
 * Registrar estabelecimento (UC-01, docs/wireframes.md). Sem conexão, mostra
 * "Conectar com o Google"; de volta do Google, a lista de perfis da conta.
 */
export default async function RegistrarEstabelecimento({
  searchParams,
}: {
  searchParams: Promise<{ [chave: string]: string | string[] | undefined }>;
}) {
  const usuario = await exigirUsuario();
  const lojas = await estabelecimentosDoUsuario(banco(), usuario.id);
  const atual = lojas[0];
  const erro = mensagemDoMotivo((await searchParams).erro);
  const conexao = await perfisDaConexao(banco(), clienteGoogle(), {
    usuarioId: usuario.id,
    pendenteId: (await cookies()).get(COOKIE_DA_CONEXAO)?.value,
  });

  return (
    <Estrutura
      estabelecimentos={lojas}
      estabelecimentoAtual={atual?.id}
      // Sem estabelecimento ainda, o menu mostra só o que vale para todos.
      papel={atual?.papel ?? "convidado"}
      paginaAtual={ROTAS.registrarEstabelecimento}
      acaoSair={sair}
    >
      <h1>Registrar estabelecimento</h1>
      {erro && <MensagemDeErro>{erro}</MensagemDeErro>}
      {conexao.situacao === "acesso-falhou" && (
        <MensagemDeErro>{MENSAGENS["acesso-falhou"]}</MensagemDeErro>
      )}
      {conexao.situacao === "sem-perfil" && (
        <MensagemDeErro>{MENSAGENS["sem-perfil"]}</MensagemDeErro>
      )}
      {conexao.situacao === "perfis" ? (
        <form action={registrarPerfil} className={estilos.formulario}>
          <EscolhaUnica
            legenda="Qual perfil do Google registrar?"
            nome="perfil"
            opcoes={conexao.perfis.map((p) => ({
              valor: p.id,
              rotulo: p.titulo,
            }))}
            valorInicial={conexao.perfis[0].id}
          />
          <BotaoDeEnvio
            texto="Registrar estabelecimento"
            enviando="Registrando…"
          />
        </form>
      ) : (
        <form action={conectarComGoogle} className={estilos.formulario}>
          <p>
            Para registrar um estabelecimento, autorize o Mesa10 a acessar o
            perfil dele no Google Business Profile. O Mesa10 lê as avaliações e
            publica as respostas; a senha do Google não passa por aqui.
          </p>
          <BotaoDeEnvio
            texto="Conectar com o Google"
            enviando="Conectando ao Google…"
          />
        </form>
      )}
    </Estrutura>
  );
}
