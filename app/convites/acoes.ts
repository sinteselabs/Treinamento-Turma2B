"use server";

import { revalidatePath } from "next/cache";
import { AcessoNegado } from "../../src/access/exigirAcesso";
import { provedorDeAutenticacao } from "../../src/auth/escolher";
import { exigirUsuario, origemDaRequisicao } from "../../src/auth/sessao";
import { banco } from "../../src/data/banco";
import {
  enviarConvite,
  type ResultadoDoEnvio,
} from "../../src/invites/convites";
import { ROTAS } from "../../src/ui";

export type EstadoDoEnvio = {
  /** Muda a cada envio, para o formulário voltar limpo ou com o que foi digitado. */
  versao: number;
  digitado: string;
  resultado?: ResultadoDoEnvio;
};

const texto = (v: FormDataEntryValue | null) =>
  typeof v === "string" ? v : "";

/** "Enviar convite" e "Reenviar". Só o root envia, conferido no servidor. */
export async function enviar(
  estado: EstadoDoEnvio,
  dados: FormData,
): Promise<EstadoDoEnvio> {
  const usuario = await exigirUsuario();
  const digitado = texto(dados.get("email"));
  const responder = (resultado: ResultadoDoEnvio): EstadoDoEnvio => ({
    versao: estado.versao + 1,
    digitado: resultado.ok ? "" : digitado,
    resultado,
  });
  try {
    const resultado = await enviarConvite(banco(), provedorDeAutenticacao(), {
      usuarioId: usuario.id,
      estabelecimentoId: texto(dados.get("estabelecimento")),
      email: digitado,
      origem: await origemDaRequisicao(),
    });
    revalidatePath(ROTAS.convites);
    return responder(resultado);
  } catch (erro) {
    return responder({
      ok: false,
      erro:
        erro instanceof AcessoNegado
          ? "Só o responsável pelo estabelecimento convida."
          : "Não foi possível enviar o convite agora. Tente de novo.",
    });
  }
}
