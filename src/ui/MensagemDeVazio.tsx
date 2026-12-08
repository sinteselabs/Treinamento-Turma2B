import type { ReactNode } from "react";
import estilos from "./Mensagens.module.css";

/** Aviso de que ainda não há dados, com o que fazer a seguir quando houver. */
export function MensagemDeVazio({
  titulo,
  children,
}: {
  titulo: string;
  children?: ReactNode;
}) {
  return (
    <div role="status" className={`${estilos.mensagem} ${estilos.vazio}`}>
      <span aria-hidden="true" className={estilos.icone}>
        i
      </span>
      <div>
        <p className={estilos.titulo}>{titulo}</p>
        {children && <p className={estilos.texto}>{children}</p>}
      </div>
    </div>
  );
}
