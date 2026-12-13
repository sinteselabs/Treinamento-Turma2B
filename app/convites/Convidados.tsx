"use client";

import { useActionState } from "react";
import type { Situacao } from "../../src/invites/regras";
import { Botao, Campo, MensagemDeVazio } from "../../src/ui";
import { useFocoNoResultado } from "../../src/ui/foco";
import { enviar } from "./acoes";
import estilos from "./convites.module.css";

export type Convidado = {
  email: string;
  situacao: Situacao;
};

/** O formulário de convite e a lista, com "Reenviar" nos pendentes. */
export function Convidados({
  estabelecimentoId,
  convites,
}: {
  estabelecimentoId: string;
  convites: Convidado[];
}) {
  const [estado, acao, enviando] = useActionState(enviar, {
    versao: 0,
    digitado: "",
  });
  const resultado = estado.resultado;
  const area = useFocoNoResultado(estado.versao);

  return (
    <div ref={area}>
      <form
        key={estado.versao}
        action={acao}
        noValidate
        className={estilos.formulario}
      >
        <input type="hidden" name="estabelecimento" value={estabelecimentoId} />
        <Campo
          id="email"
          name="email"
          type="email"
          rotulo="E-mail"
          autoComplete="off"
          inputMode="email"
          defaultValue={estado.digitado}
          erro={resultado && !resultado.ok ? resultado.erro : undefined}
        />
        <Botao type="submit" disabled={enviando}>
          {enviando ? "Enviando…" : "Enviar convite"}
        </Botao>
      </form>
      {resultado?.ok && (
        <p role="status">Convite enviado para {resultado.email}.</p>
      )}

      <h2>Convidados</h2>
      {convites.length === 0 ? (
        <MensagemDeVazio titulo="Ainda não há convidados">
          Envie um convite pelo formulário acima.
        </MensagemDeVazio>
      ) : (
        <ul className={estilos.lista}>
          {convites.map((c, posicao) => (
            <li key={posicao} className={estilos.convite}>
              <span className={estilos.email}>{c.email}</span>
              <span>{c.situacao}</span>
              {c.situacao === "pendente" && (
                <form action={acao}>
                  <input
                    type="hidden"
                    name="estabelecimento"
                    value={estabelecimentoId}
                  />
                  <input type="hidden" name="email" value={c.email} />
                  <Botao
                    type="submit"
                    variante="secundaria"
                    disabled={enviando}
                    aria-label={`Reenviar convite para ${c.email}`}
                  >
                    Reenviar
                  </Botao>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
