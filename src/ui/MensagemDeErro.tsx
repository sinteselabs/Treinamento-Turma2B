import type { ReactNode } from "react";
import estilos from "./Mensagens.module.css";

/** Erro curto junto ao que falhou. Tem ícone e a palavra "Erro", não só a cor. */
export function MensagemDeErro({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <p id={id} role="alert" className={`${estilos.mensagem} ${estilos.erro}`}>
      <span aria-hidden="true" className={estilos.icone}>
        !
      </span>
      <span>
        <strong>Erro:</strong> {children}
      </span>
    </p>
  );
}
