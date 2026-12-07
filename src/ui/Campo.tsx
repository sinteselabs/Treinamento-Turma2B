import type { InputHTMLAttributes } from "react";
import { MensagemDeErro } from "./MensagemDeErro";
import estilos from "./Campo.module.css";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  rotulo: string;
  dica?: string;
  erro?: string;
};

/** Campo com rótulo visível; dica e erro são ligados ao campo para o leitor de tela. */
export function Campo({ id, rotulo, dica, erro, ...resto }: Props) {
  const idDica = dica ? `${id}-dica` : undefined;
  const idErro = erro ? `${id}-erro` : undefined;
  const descricao = [idDica, idErro].filter(Boolean).join(" ") || undefined;
  return (
    <div className={estilos.campo}>
      <label htmlFor={id} className={estilos.rotulo}>
        {rotulo}
      </label>
      {dica && (
        <p id={idDica} className={estilos.dica}>
          {dica}
        </p>
      )}
      <input
        id={id}
        className={estilos.entrada}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao}
        {...resto}
      />
      {erro && <MensagemDeErro id={idErro}>{erro}</MensagemDeErro>}
    </div>
  );
}
