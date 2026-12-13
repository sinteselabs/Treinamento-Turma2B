"use client";

import { useActionState } from "react";
import type { TomDeVoz } from "../../src/establishments/tom";
import { Botao, EscolhaUnica, MensagemDeErro } from "../../src/ui";
import { useFocoNoResultado } from "../../src/ui/foco";
import { salvarTomDaIa, type ErroDoTom, type EstadoDoTom } from "./acoes";
import estilos from "./tom.module.css";

const ERROS: Record<ErroDoTom, string> = {
  falha: "Não foi possível salvar agora. Tente de novo em alguns minutos.",
  "acesso-negado": "Só o responsável pelo estabelecimento muda o tom.",
  "tom-desconhecido": "Este tom não está mais na lista. Escolha outro.",
};

/** Se a chamada ao servidor cair (rede, erro 500), a tela avisa e o tom anterior continua. */
async function salvarComAviso(
  estado: EstadoDoTom,
  dados: FormData,
): Promise<EstadoDoTom> {
  try {
    return await salvarTomDaIa(estado, dados);
  } catch {
    return {
      versao: estado.versao + 1,
      tomAtual: estado.tomAtual,
      resultado: { ok: false, erro: "falha" },
    };
  }
}

export function FormularioDeTom({
  estabelecimentoId,
  tons,
  tomAtual,
}: {
  estabelecimentoId: string;
  tons: TomDeVoz[];
  tomAtual: string;
}) {
  const [estado, acao, salvando] = useActionState(salvarComAviso, {
    versao: 0,
    tomAtual,
  });
  const resultado = estado.resultado;
  const nomeAtual = tons.find((t) => t.id === estado.tomAtual)?.nome;
  const area = useFocoNoResultado(estado.versao);

  return (
    <form
      ref={area}
      key={estado.versao}
      action={acao}
      className={estilos.formulario}
    >
      <input type="hidden" name="estabelecimento" value={estabelecimentoId} />
      {/* Enquanto salva, a lista e o botão ficam desativados. */}
      <fieldset
        disabled={salvando}
        aria-busy={salvando || undefined}
        className={estilos.envolve}
      >
        <EscolhaUnica
          legenda="Tom de voz das respostas"
          nome="tom"
          valorInicial={estado.tomAtual}
          opcoes={tons.map((t) => ({
            valor: t.id,
            rotulo: t.nome,
            descricao: t.padrao
              ? "Padrão: usado quando nenhum tom foi escolhido."
              : undefined,
          }))}
        />
        {resultado?.ok && (
          <p role="status" className={estilos.salvo}>
            Tom salvo: {resultado.nome}. As próximas respostas usam este tom; as
            já publicadas não mudam.
          </p>
        )}
        {resultado && !resultado.ok && (
          <MensagemDeErro>
            {ERROS[resultado.erro]} O tom continua: {nomeAtual}.
          </MensagemDeErro>
        )}
        <Botao type="submit">{salvando ? "Salvando…" : "Salvar"}</Botao>
      </fieldset>
    </form>
  );
}
