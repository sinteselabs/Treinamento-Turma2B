"use client";

import { useActionState, useId } from "react";
import { Botao, MensagemDeErro } from "../../src/ui";
import { useFocoNoResultado } from "../../src/ui/foco";
import { excluirMeuEstabelecimento, excluirMinhaConta } from "./acoes";
import estilos from "./conta.module.css";

type Props =
  | { tipo: "conta" }
  | { tipo: "estabelecimento"; estabelecimentoId: string; nome: string };

/**
 * Exclusão com confirmação marcada (05-02): sem ela o servidor recusa. Enquanto exclui,
 * o formulário fica desativado.
 */
export function FormularioDeExclusao(props: Props) {
  // A ação do servidor vai direto: o formulário funciona antes do JavaScript carregar.
  const [estado, acao, excluindo] = useActionState(
    props.tipo === "conta" ? excluirMinhaConta : excluirMeuEstabelecimento,
    { versao: 0 },
  );
  const id = useId();
  const area = useFocoNoResultado(estado.versao);
  const alvo = props.tipo === "conta" ? "minha conta" : props.nome;
  const consequencia =
    props.tipo === "conta"
      ? "meu nome, meu e-mail, meus acessos e os convites enviados a mim serão apagados"
      : `as avaliações, as respostas, os convites e os acessos de ${props.nome} serão apagados`;

  return (
    <form ref={area} action={acao} className={estilos.exclusao}>
      {props.tipo === "estabelecimento" && (
        <input
          type="hidden"
          name="estabelecimento"
          value={props.estabelecimentoId}
        />
      )}
      <fieldset disabled={excluindo} className={estilos.envolve}>
        <div className={estilos.confirmacao}>
          <input
            id={id}
            type="checkbox"
            name="confirmo"
            value="sim"
            required
            aria-describedby={estado.erro ? `${id}-erro` : undefined}
          />
          <label htmlFor={id}>
            Entendo que {consequencia}, e que isso não pode ser desfeito.
          </label>
        </div>
        {estado.erro && (
          <MensagemDeErro id={`${id}-erro`}>{estado.erro}</MensagemDeErro>
        )}
        <Botao type="submit">
          {excluindo ? "Excluindo…" : `Excluir ${alvo}`}
        </Botao>
      </fieldset>
    </form>
  );
}
