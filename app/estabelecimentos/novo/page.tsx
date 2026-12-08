import type { Metadata } from "next";
import { exigirUsuario } from "../../../src/auth/sessao";
import { estabelecimentosDoUsuario } from "../../../src/auth/usuarios";
import { banco } from "../../../src/data/banco";
import { Estrutura, MensagemDeVazio, ROTAS } from "../../../src/ui";
import { sair } from "../../entrar/acoes";

export const metadata: Metadata = {
  title: "Registrar estabelecimento · Mesa10",
};

/** Registrar estabelecimento. Por ora só a estrutura; o registro com o Google chega na 02-02. */
export default async function RegistrarEstabelecimento() {
  const usuario = await exigirUsuario();
  const lojas = await estabelecimentosDoUsuario(banco(), usuario.id);
  const atual = lojas[0];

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
      <p>Bem-vindo, {usuario.nome}.</p>
      <MensagemDeVazio titulo="Conectar com o Google chega em breve">
        O registro do estabelecimento pelo Google é construído na tarefa 02-02.
      </MensagemDeVazio>
    </Estrutura>
  );
}
