"use server";

import { redirect } from "next/navigation";
import { AcessoNegado } from "../../src/access/exigirAcesso";
import { provedorDeAutenticacao } from "../../src/auth/escolher";
import { excluirConta } from "../../src/auth/exclusao";
import { registrar } from "../../src/auth/registro";
import { ROTA_ENTRAR } from "../../src/auth/servico";
import { exigirUsuario, poteDaRequisicao } from "../../src/auth/sessao";
import { banco } from "../../src/data/banco";
import { excluirEstabelecimento } from "../../src/establishments/exclusao";
import { clienteGoogle } from "../../src/google/escolher";
import { ROTAS } from "../../src/ui";

export type EstadoDaExclusao = { versao: number; erro?: string };

const texto = (v: FormDataEntryValue | null) =>
  typeof v === "string" ? v : "";
const SEM_CONFIRMACAO = "Marque a confirmação para excluir.";
const FALHA =
  "Não foi possível excluir agora. Tente de novo em alguns minutos.";
const nomeDoErro = (erro: unknown) =>
  erro instanceof Error ? erro.name : "desconhecido";

/** "Excluir <estabelecimento>" da tela Minha conta (05-02). Só o root, no servidor. */
export async function excluirMeuEstabelecimento(
  estado: EstadoDaExclusao,
  dados: FormData,
): Promise<EstadoDaExclusao> {
  const usuario = await exigirUsuario();
  const versao = estado.versao + 1;
  if (dados.get("confirmo") !== "sim") return { versao, erro: SEM_CONFIRMACAO };
  try {
    await excluirEstabelecimento(
      banco(),
      clienteGoogle(),
      usuario.id,
      texto(dados.get("estabelecimento")),
    );
  } catch (erro) {
    if (erro instanceof AcessoNegado)
      return {
        versao,
        erro: "Só o responsável pelo estabelecimento o exclui.",
      };
    // Só o tipo do erro (#57): a mensagem pode trazer detalhe do banco.
    registrar("exclusão de estabelecimento falhou", { erro: nomeDoErro(erro) });
    return { versao, erro: FALHA };
  }
  redirect(`${ROTAS.conta}?excluido=1`);
}

/** "Excluir minha conta" (05-02): recusada para quem ainda é root; depois, encerra a sessão. */
export async function excluirMinhaConta(
  estado: EstadoDaExclusao,
  dados: FormData,
): Promise<EstadoDaExclusao> {
  const usuario = await exigirUsuario();
  const versao = estado.versao + 1;
  if (dados.get("confirmo") !== "sim") return { versao, erro: SEM_CONFIRMACAO };
  let r;
  try {
    r = await excluirConta(banco(), usuario.id);
  } catch (erro) {
    registrar("exclusão de conta falhou", { erro: nomeDoErro(erro) });
    return { versao, erro: FALHA };
  }
  if (!r.ok)
    return {
      versao,
      erro: `Você é responsável por ${r.estabelecimentos.join(", ")}. Exclua antes esses estabelecimentos.`,
    };
  await provedorDeAutenticacao().sair(await poteDaRequisicao());
  redirect(`${ROTA_ENTRAR}?excluida=1`);
}
