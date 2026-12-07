import type { ChangeEventHandler } from "react";
import { marcacao, type Opcao } from "./EscolhaUnica";
import estilos from "./Escolha.module.css";

export const PERIODOS_PADRAO: Opcao[] = [
  { valor: "7d", rotulo: "7 dias" },
  { valor: "30d", rotulo: "30 dias" },
  { valor: "90d", rotulo: "90 dias" },
];

type Props = {
  nome?: string;
  legenda?: string;
  opcoes?: Opcao[];
  valor?: string;
  valorInicial?: string;
  aoMudar?: ChangeEventHandler<HTMLInputElement>;
};

/**
 * Grupo de botões de período, de escolha única. São rádios nativos com cara de botão:
 * Tab entra no grupo, as setas trocam o período e o marcado tem borda e fundo, não só cor.
 */
export function BotoesDePeriodo({
  nome = "periodo",
  legenda = "Período",
  opcoes = PERIODOS_PADRAO,
  valor,
  valorInicial = opcoes[0]?.valor,
  aoMudar,
}: Props) {
  return (
    <fieldset className={estilos.grupo}>
      <legend className={estilos.legenda}>{legenda}</legend>
      <div className={estilos.segmentos}>
        {opcoes.map((opcao) => {
          const id = `${nome}-${opcao.valor}`;
          return (
            <label key={opcao.valor} htmlFor={id} className={estilos.segmento}>
              <input
                id={id}
                type="radio"
                name={nome}
                value={opcao.valor}
                className={estilos.radioOculto}
                {...marcacao(opcao.valor, valor, valorInicial, aoMudar)}
              />
              {opcao.rotulo}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
