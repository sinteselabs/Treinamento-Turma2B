import type { ChangeEventHandler } from "react";
import estilos from "./Escolha.module.css";

export type Opcao = { valor: string; rotulo: string; descricao?: string };

type Props = {
  legenda: string;
  nome: string;
  opcoes: Opcao[];
  /** Valor marcado, quando o componente pai controla a escolha. */
  valor?: string;
  /** Valor marcado de início, quando o formulário controla a escolha. */
  valorInicial?: string;
  aoMudar?: ChangeEventHandler<HTMLInputElement>;
};

/**
 * Lista de opções de escolha única (por exemplo, o tom da IA), com botões de rádio
 * nativos: as setas trocam a opção e a legenda dá nome ao grupo.
 */
export function EscolhaUnica({
  legenda,
  nome,
  opcoes,
  valor,
  valorInicial,
  aoMudar,
}: Props) {
  return (
    <fieldset className={estilos.grupo}>
      <legend className={estilos.legenda}>{legenda}</legend>
      <div className={estilos.lista}>
        {opcoes.map((opcao) => {
          const id = `${nome}-${opcao.valor}`;
          return (
            <label key={opcao.valor} htmlFor={id} className={estilos.opcao}>
              <input
                id={id}
                type="radio"
                name={nome}
                value={opcao.valor}
                className={estilos.radio}
                {...marcacao(opcao.valor, valor, valorInicial, aoMudar)}
                // O nome é só o rótulo; a descrição entra como descrição.
                aria-labelledby={`${id}-rotulo`}
                aria-describedby={
                  opcao.descricao ? `${id}-descricao` : undefined
                }
              />
              <span>
                <span id={`${id}-rotulo`} className={estilos.rotulo}>
                  {opcao.rotulo}
                </span>
                {opcao.descricao && (
                  <span id={`${id}-descricao`} className={estilos.descricao}>
                    {opcao.descricao}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Controlado se houver `valor`; senão, só marca o valor inicial. */
export function marcacao(
  opcao: string,
  valor: string | undefined,
  valorInicial: string | undefined,
  aoMudar: ChangeEventHandler<HTMLInputElement> | undefined,
) {
  if (valor !== undefined) {
    return { checked: opcao === valor, onChange: aoMudar ?? (() => {}) };
  }
  return { defaultChecked: opcao === valorInicial, onChange: aoMudar };
}
