import { useId } from "react";
import estilos from "./CartaoMetrica.module.css";

type Variacao = { sentido: "positivo" | "negativo"; texto: string };

/** Número grande com um rótulo. A variação traz seta e texto, não só a cor. */
export function CartaoMetrica({
  rotulo,
  valor,
  variacao,
}: {
  rotulo: string;
  valor: string;
  variacao?: Variacao;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={estilos.cartao}>
      <h3 id={id} className={estilos.rotulo}>
        {rotulo}
      </h3>
      <p className={estilos.valor}>{valor}</p>
      {variacao && (
        <p className={`${estilos.variacao} ${estilos[variacao.sentido]}`}>
          <span aria-hidden="true">
            {variacao.sentido === "positivo" ? "▲" : "▼"}
          </span>{" "}
          <span className="so-leitor">
            {variacao.sentido === "positivo" ? "Alta: " : "Queda: "}
          </span>
          {variacao.texto}
        </p>
      )}
    </section>
  );
}
