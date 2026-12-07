import { useId, type ReactNode } from "react";
import estilos from "./Grafico.module.css";

export type LinhaDoGrafico = { rotulo: string; valor: number };

/**
 * Invólucro de gráfico: título, o desenho (decorativo para o leitor de tela) e a mesma
 * informação em tabela, que abre pelo teclado. Sem `children`, desenha barras simples.
 */
export function Grafico({
  titulo,
  colunaRotulo,
  colunaValor,
  linhas,
  children,
}: {
  titulo: string;
  colunaRotulo: string;
  colunaValor: string;
  linhas: LinhaDoGrafico[];
  children?: ReactNode;
}) {
  const id = useId();
  const maior = Math.max(1, ...linhas.map((l) => l.valor));
  return (
    <figure aria-labelledby={id} className={estilos.grafico}>
      <figcaption id={id} className={estilos.titulo}>
        {titulo}
      </figcaption>
      <div aria-hidden="true" className={estilos.desenho}>
        {children ??
          linhas.map((linha) => (
            <div key={linha.rotulo} className={estilos.linha}>
              <span className={estilos.rotulo}>{linha.rotulo}</span>
              <progress
                className={estilos.barra}
                value={linha.valor}
                max={maior}
              />
              <span className={estilos.valor}>{linha.valor}</span>
            </div>
          ))}
      </div>
      <details className={estilos.tabela}>
        <summary>Ver os dados em tabela</summary>
        <table>
          <caption className="so-leitor">{titulo}</caption>
          <thead>
            <tr>
              <th scope="col">{colunaRotulo}</th>
              <th scope="col">{colunaValor}</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((linha) => (
              <tr key={linha.rotulo}>
                <th scope="row">{linha.rotulo}</th>
                <td>{linha.valor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
