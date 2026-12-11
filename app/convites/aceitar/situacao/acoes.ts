"use server";

import { redirect } from "next/navigation";
import { provedorDeAutenticacao } from "../../../../src/auth/escolher";
import {
  origemDaRequisicao,
  poteDaRequisicao,
} from "../../../../src/auth/sessao";
import { banco } from "../../../../src/data/banco";
import {
  aceitarConvite,
  pedirEntradaDoConvite,
} from "../../../../src/invites/aceite";
import { ROTA_ACEITAR } from "../../../../src/invites/convites";
import { ROTAS } from "../../../../src/ui";

export type EstadoDoAceite = {
  versao: number;
  nome: string;
  enviado?: boolean;
  erroNome?: string;
  erro?: string;
};

const texto = (v: FormDataEntryValue | null) =>
  typeof v === "string" ? v : "";

/**
 * Com sessão, aceita e leva ao Painel; sem sessão, envia o link de entrada para o e-mail
 * do convite.
 */
export async function continuar(
  estado: EstadoDoAceite,
  dados: FormData,
): Promise<EstadoDoAceite> {
  const codigo = texto(dados.get("codigo"));
  const nome = texto(dados.get("nome"));
  const proximo = { versao: estado.versao + 1, nome };
  const provedor = provedorDeAutenticacao();
  const pote = await poteDaRequisicao();
  const sessao = await provedor.usuario(pote);

  if (!sessao) {
    const r = await pedirEntradaDoConvite(banco(), provedor, pote, {
      codigo,
      nome,
      origem: await origemDaRequisicao(),
    });
    if (r.ok) return { ...proximo, enviado: true };
    if (r.erro || r.erroNome)
      return { ...proximo, erro: r.erro, erroNome: r.erroNome };
  } else {
    const r = await aceitarConvite(banco(), sessao, codigo, nome || undefined);
    if (r.ok)
      redirect(`${ROTAS.painel}?estabelecimento=${r.estabelecimentoId}`);
    if (r.erro || r.erroNome)
      return { ...proximo, erro: r.erro, erroNome: r.erroNome };
  }
  // O convite mudou enquanto a tela estava aberta: ela é refeita e explica.
  redirect(`${ROTA_ACEITAR}?codigo=${encodeURIComponent(codigo)}`);
}

/** Sai da conta errada e volta ao convite. */
export async function sairEVoltar(dados: FormData): Promise<void> {
  await provedorDeAutenticacao().sair(await poteDaRequisicao());
  const codigo = encodeURIComponent(texto(dados.get("codigo")));
  redirect(`${ROTA_ACEITAR}?codigo=${codigo}`);
}
