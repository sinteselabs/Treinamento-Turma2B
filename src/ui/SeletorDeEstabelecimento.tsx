import type { ChangeEventHandler } from "react";
import estilos from "./Campo.module.css";

export type EstabelecimentoDoSeletor = { id: string; nome: string };

type Props = {
  estabelecimentos: EstabelecimentoDoSeletor[];
  id?: string;
  nome?: string;
  rotulo?: string;
  valor?: string;
  valorInicial?: string;
  aoMudar?: ChangeEventHandler<HTMLSelectElement>;
};

/** Lista para trocar de estabelecimento. Usa o seletor nativo: teclado e celular de graça. */
export function SeletorDeEstabelecimento({
  estabelecimentos,
  id = "seletor-estabelecimento",
  nome = "estabelecimento",
  rotulo = "Estabelecimento",
  valor,
  valorInicial,
  aoMudar,
}: Props) {
  const controle =
    valor !== undefined
      ? { value: valor, onChange: aoMudar ?? (() => {}) }
      : { defaultValue: valorInicial, onChange: aoMudar };
  return (
    <div className={estilos.campo}>
      <label htmlFor={id} className={estilos.rotulo}>
        {rotulo}
      </label>
      <select id={id} name={nome} className={estilos.entrada} {...controle}>
        {estabelecimentos.map((e) => (
          <option key={e.id} value={e.id}>
            {e.nome}
          </option>
        ))}
      </select>
    </div>
  );
}
