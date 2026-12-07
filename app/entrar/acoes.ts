"use server";

import { redirect } from "next/navigation";
import { provedorDeAutenticacao } from "../../src/auth/escolher";
import { origemDaRequisicao, poteDaRequisicao } from "../../src/auth/sessao";
import {
  pedirLink,
  ROTA_ENTRAR,
  type ResultadoDoPedido,
} from "../../src/auth/servico";
import type { Modo } from "../../src/auth/validacao";
import { banco } from "../../src/data/banco";

export type EstadoDoFormulario = {
  /** Muda a cada envio, para o formulário voltar com o que foi digitado. */
  versao: number;
  valores: { nome: string; email: string };
  resultado?: ResultadoDoPedido;
};

const texto = (dados: FormData, campo: string) => {
  const valor = dados.get(campo);
  return typeof valor === "string" ? valor : "";
};

/** Pede o link de entrada (criar conta ou entrar). */
export async function pedirLinkDeEntrada(
  estado: EstadoDoFormulario,
  dados: FormData,
): Promise<EstadoDoFormulario> {
  const modo: Modo = texto(dados, "modo") === "criar" ? "criar" : "entrar";
  const valores = { nome: texto(dados, "nome"), email: texto(dados, "email") };
  const resultado = await pedirLink(
    banco(),
    provedorDeAutenticacao(),
    await poteDaRequisicao(),
    { modo, ...valores, origem: await origemDaRequisicao() },
  );
  return { versao: estado.versao + 1, valores, resultado };
}

/** Encerra a sessão e volta para "Entrar". */
export async function sair(): Promise<void> {
  await provedorDeAutenticacao().sair(await poteDaRequisicao());
  redirect(`${ROTA_ENTRAR}?saiu=1`);
}
