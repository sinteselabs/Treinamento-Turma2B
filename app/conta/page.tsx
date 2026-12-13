import type { Metadata } from "next";
import { exigirUsuario } from "../../src/auth/sessao";
import { estabelecimentosDoUsuario } from "../../src/auth/usuarios";
import { banco } from "../../src/data/banco";
import { Estrutura, ROTAS } from "../../src/ui";
import { sair } from "../entrar/acoes";
import { FormularioDeExclusao } from "./FormularioDeExclusao";
import estilos from "./conta.module.css";

export const metadata: Metadata = { title: "Minha conta · Mesa10" };

/**
 * "Minha conta" (05-02): os dados da pessoa, a exclusão dos estabelecimentos em que ela é
 * root e a exclusão da conta, recusada enquanto ela for root de algum (ponto 13).
 */
export default async function MinhaConta({
  searchParams,
}: {
  searchParams: Promise<{ [chave: string]: string | string[] | undefined }>;
}) {
  const usuario = await exigirUsuario();
  const lojas = await estabelecimentosDoUsuario(banco(), usuario.id);
  const busca = await searchParams;
  const atual = lojas.find((l) => l.id === busca.estabelecimento) ?? lojas[0];
  const meus = lojas.filter((l) => l.papel === "root");

  return (
    <Estrutura
      estabelecimentos={lojas}
      estabelecimentoAtual={atual?.id}
      // Sem estabelecimento, o menu mostra só o que vale para todos.
      papel={atual?.papel ?? "convidado"}
      paginaAtual={ROTAS.conta}
      acaoSair={sair}
    >
      <h1>Minha conta</h1>
      {busca.excluido === "1" && (
        <p role="status">
          Estabelecimento excluído, com as avaliações, as respostas, os convites
          e os acessos dele.
        </p>
      )}
      <dl className={estilos.dados}>
        <dt>Nome</dt>
        <dd>{usuario.nome}</dd>
        <dt>E-mail</dt>
        <dd>{usuario.email}</dd>
      </dl>

      {meus.length > 0 && (
        <section aria-labelledby="meus" className={estilos.secao}>
          <h2 id="meus">Estabelecimentos em que você é responsável</h2>
          <p className={estilos.dica}>
            Excluir um estabelecimento apaga as avaliações, as respostas, os
            convites e os acessos dele, e desfaz a conexão com o Google.
          </p>
          <ul className={estilos.lista}>
            {meus.map((l) => (
              <li key={l.id}>
                <h3>{l.nome}</h3>
                <FormularioDeExclusao
                  tipo="estabelecimento"
                  estabelecimentoId={l.id}
                  nome={l.nome}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="excluir-conta" className={estilos.secao}>
        <h2 id="excluir-conta">Excluir conta</h2>
        {meus.length > 0 ? (
          <p>
            Você é responsável por {meus.map((l) => l.nome).join(", ")}. Para
            excluir a conta, exclua antes esses estabelecimentos.
          </p>
        ) : (
          <>
            <p className={estilos.dica}>
              Excluir a conta apaga seu nome, seu e-mail, seus acessos e os
              convites enviados a você. Para usar o Mesa10 de novo, crie uma
              conta.
            </p>
            <FormularioDeExclusao tipo="conta" />
          </>
        )}
      </section>
    </Estrutura>
  );
}
