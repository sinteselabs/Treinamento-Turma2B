"use client";

import { useFormStatus } from "react-dom";
import { Botao } from "../../../src/ui";

/** Botão do formulário: desativado enquanto envia, para não enviar duas vezes. */
export function BotaoDeEnvio({
  texto,
  enviando,
}: {
  texto: string;
  enviando: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Botao type="submit" disabled={pending}>
      {pending ? enviando : texto}
    </Botao>
  );
}
