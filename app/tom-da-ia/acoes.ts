"use server";

import { AcessoNegado } from "../../src/access/exigirAcesso";
import { exigirUsuario } from "../../src/auth/sessao";
import { banco } from "../../src/data/banco";
import { salvarTom } from "../../src/establishments/tom";

export type ErroDoTom = "falha" | "acesso-negado" | "tom-desconhecido";

export type EstadoDoTom = {
  versao: number;
  /** O tom guardado agora: depois de uma falha, continua o anterior. */
  tomAtual: string;
  resultado?: { ok: true; nome: string } | { ok: false; erro: ErroDoTom };
};

const texto = (v: FormDataEntryValue | null) =>
  typeof v === "string" ? v : "";

/** "Salvar" da tela Tom da IA. Só o root grava (FR-12), conferido no servidor. */
export async function salvarTomDaIa(
  estado: EstadoDoTom,
  dados: FormData,
): Promise<EstadoDoTom> {
  const usuario = await exigirUsuario();
  const versao = estado.versao + 1;
  const falhou = (erro: ErroDoTom): EstadoDoTom => ({
    versao,
    tomAtual: estado.tomAtual,
    resultado: { ok: false, erro },
  });
  try {
    const r = await salvarTom(
      banco(),
      usuario.id,
      texto(dados.get("estabelecimento")),
      texto(dados.get("tom")),
    );
    if (!r.ok) return falhou(r.motivo);
    return {
      versao,
      tomAtual: r.tom.id,
      resultado: { ok: true, nome: r.tom.nome },
    };
  } catch (erro) {
    return falhou(erro instanceof AcessoNegado ? "acesso-negado" : "falha");
  }
}
