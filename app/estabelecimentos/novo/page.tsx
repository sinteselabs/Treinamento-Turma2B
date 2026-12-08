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
import {
  alvoDaReconexao,
  desconectadosDoUsuario,
  enderecoDaTela,
} from "../../../src/establishments/reconexao";
import { clienteGoogle } from "../../../src/google/escolher";
import {
  AcessoNegado,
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
 * "Conectar com o Google"; de volta do Google, a lista de perfis da conta. Com
 * `?reconectar=<id>` (#12), a mesma tela reconecta um estabelecimento desconectado.
 */
export default async function RegistrarEstabelecimento({
  searchParams,
}: {
  searchParams: Promise<{ [chave: string]: string | string[] | undefined }>;
}) {
  const usuario = await exigirUsuario();
  const lojas = await estabelecimentosDoUsuario(banco(), usuario.id);
  const q = await searchParams;
  const alvo =
    q.reconectar === undefined
      ? null
      : await alvoDaReconexao(banco(), usuario.id, q.reconectar);
  const atual = alvo && alvo.situacao !== "negado" ? alvo : lojas[0];
  const papel = lojas.find((l) => l.id === atual?.id)?.papel ?? "convidado";
  const erro = mensagemDoMotivo(q.erro);
  const conexao = await perfisDaConexao(banco(), clienteGoogle(), {
    usuarioId: usuario.id,
    pendenteId: (await cookies()).get(COOKIE_DA_CONEXAO)?.value,
  });
  const desconectados = alvo
    ? []
    : await desconectadosDoUsuario(banco(), usuario.id);
  const reconectar = alvo?.situacao === "desconectado" && (
    <input type="hidden" name="reconectar" value={alvo.id} />
  );

  return (
    <Estrutura
      estabelecimentos={lojas}
      estabelecimentoAtual={atual?.id}
      // Sem estabelecimento ainda, o menu mostra só o que vale para todos.
      papel={papel}
      paginaAtual={ROTAS.registrarEstabelecimento}
      acaoSair={sair}
    >
      {alvo?.situacao === "negado" ? (
        <AcessoNegado
          motivo={MENSAGENS["reconexao-negada"]}
          voltarPara={ROTAS.registrarEstabelecimento}
          textoVoltar="Voltar a Registrar estabelecimento"
        />
      ) : (
        <>
          <h1>
            {alvo ? `Reconectar ${alvo.nome}` : "Registrar estabelecimento"}
          </h1>
          {erro && <MensagemDeErro>{erro}</MensagemDeErro>}
          {conexao.situacao === "acesso-falhou" && (
            <MensagemDeErro>{MENSAGENS["acesso-falhou"]}</MensagemDeErro>
          )}
          {conexao.situacao === "sem-perfil" && (
            <MensagemDeErro>{MENSAGENS["sem-perfil"]}</MensagemDeErro>
          )}
          {alvo?.situacao === "conectado" ? (
            <p>
              {alvo.nome} está conectado ao Google.{" "}
              <a href={`${ROTAS.painel}?estabelecimento=${alvo.id}`}>
                Ir ao Painel
              </a>
            </p>
          ) : conexao.situacao === "perfis" ? (
            <form action={registrarPerfil} className={estilos.formulario}>
              {reconectar}
              <EscolhaUnica
                legenda={
                  alvo
                    ? "Qual é o perfil do Google deste estabelecimento?"
                    : "Qual perfil do Google registrar?"
                }
                nome="perfil"
                opcoes={conexao.perfis.map((p) => ({
                  valor: p.id,
                  rotulo: p.titulo,
                }))}
                valorInicial={conexao.perfis[0].id}
              />
              <BotaoDeEnvio
                texto={alvo ? "Reconectar" : "Registrar estabelecimento"}
                enviando={alvo ? "Reconectando…" : "Registrando…"}
              />
            </form>
          ) : (
            <form action={conectarComGoogle} className={estilos.formulario}>
              {reconectar}
              <p>
                {alvo
                  ? "O Mesa10 perdeu o acesso a este estabelecimento no Google. Autorize de novo com a conta do Google que administra o perfil dele; a credencial antiga é trocada pela nova."
                  : "Para registrar um estabelecimento, autorize o Mesa10 a acessar o perfil dele no Google Business Profile. O Mesa10 lê as avaliações e publica as respostas; a senha do Google não passa por aqui."}
              </p>
              <BotaoDeEnvio
                texto="Conectar com o Google"
                enviando="Conectando ao Google…"
              />
            </form>
          )}
          {desconectados.length > 0 && (
            <section aria-labelledby="desconectados-titulo">
              <h2 id="desconectados-titulo">Desconectados do Google</h2>
              <ul>
                {desconectados.map((d) => (
                  <li key={d.id}>
                    <a href={enderecoDaTela({ reconectar: d.id })}>
                      Reconectar {d.nome}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </Estrutura>
  );
}
