"use client";

import { useActionState } from "react";
import { Botao, Campo, MensagemDeErro } from "../../../../src/ui";
import estilos from "../../convites.module.css";
import { continuar } from "./acoes";

/** Aceitar o convite ou, sem sessão, pedir o link de entrada. */
export function Continuar({
  codigo,
  pedirNome,
  rotulo,
}: {
  codigo: string;
  pedirNome: boolean;
  rotulo: string;
}) {
  const [estado, acao, enviando] = useActionState(continuar, {
    versao: 0,
    nome: "",
  });

  if (estado.enviado)
    return (
      <p role="status">
        Confira seu e-mail: enviamos um link de entrada. Ao abri-lo, o convite é
        aceito.
      </p>
    );

  return (
    <form
      key={estado.versao}
      action={acao}
      noValidate
      className={estilos.formulario}
    >
      <input type="hidden" name="codigo" value={codigo} />
      {estado.erro && <MensagemDeErro>{estado.erro}</MensagemDeErro>}
      {pedirNome && (
        <Campo
          id="nome"
          name="nome"
          rotulo="Seu nome"
          autoComplete="name"
          defaultValue={estado.nome}
          erro={estado.erroNome}
        />
      )}
      <Botao type="submit" disabled={enviando}>
        {enviando ? "Aguarde…" : rotulo}
      </Botao>
    </form>
  );
}
