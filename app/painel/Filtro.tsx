"use client";

import Form from "next/form";
import { useState } from "react";
import { Botao } from "../../src/ui/Botao";
import { BotoesDePeriodo } from "../../src/ui/BotoesDePeriodo";
import { Campo } from "../../src/ui/Campo";
import { MensagemDeErro } from "../../src/ui/MensagemDeErro";
import { ROTAS } from "../../src/ui/menu";
import { OPCOES } from "./periodo";
import estilos from "./painel.module.css";

type Props = {
  estabelecimentoId: string;
  escolha: string;
  de: string;
  ate: string;
  erro?: string;
};

/**
 * Filtro de período: um formulário GET, para o período ficar no endereço. Escolher não
 * recalcula sozinho; é o botão "Aplicar" que envia (WCAG 3.2.2).
 */
export function Filtro({ estabelecimentoId, escolha, de, ate, erro }: Props) {
  const doEndereco = { escolha, de, ate };
  const chave = JSON.stringify(doEndereco);
  const [estado, setEstado] = useState({ chave, ...doEndereco });
  // O endereço mudou (Aplicar, Voltar): os campos acompanham, sem perder o foco.
  if (estado.chave !== chave) setEstado({ chave, ...doEndereco });

  // Digitar uma data já marca "Personalizado".
  const data = (campo: "de" | "ate", rotulo: string) => (
    <Campo
      id={`periodo-campo-${campo}`}
      name={campo}
      type="date"
      rotulo={rotulo}
      value={estado[campo]}
      onChange={(e) =>
        setEstado({
          ...estado,
          escolha: "personalizado",
          [campo]: e.target.value,
        })
      }
      aria-invalid={erro ? true : undefined}
      aria-describedby={erro ? "erro-do-periodo" : undefined}
    />
  );

  return (
    <Form action={ROTAS.painel} scroll={false} className={estilos.filtro}>
      <input type="hidden" name="estabelecimento" value={estabelecimentoId} />
      <BotoesDePeriodo
        opcoes={OPCOES}
        valor={estado.escolha}
        aoMudar={(e) => setEstado({ ...estado, escolha: e.target.value })}
      />
      <div className={estilos.datas}>
        {data("de", "De")}
        {data("ate", "Até")}
        <Botao type="submit">Aplicar</Botao>
      </div>
      {erro && <MensagemDeErro id="erro-do-periodo">{erro}</MensagemDeErro>}
    </Form>
  );
}
