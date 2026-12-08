import type { ButtonHTMLAttributes } from "react";
import estilos from "./Botao.module.css";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: "primaria" | "secundaria";
};

/** Botão com área de toque de 44 px. O texto do botão é o seu nome acessível. */
export function Botao({
  variante = "primaria",
  className,
  type = "button",
  ...resto
}: Props) {
  return (
    <button
      type={type}
      className={[estilos.botao, estilos[variante], className]
        .filter(Boolean)
        .join(" ")}
      {...resto}
    />
  );
}
