"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Botao, Campo, MensagemDeErro } from "../../src/ui";
import { useFocoNoResultado } from "../../src/ui/foco";
import type { Modo } from "../../src/auth/validacao";
import { pedirLinkDeEntrada, type EstadoDoFormulario } from "./acoes";
import estilos from "./entrar.module.css";

const INICIAL: EstadoDoFormulario = {
  versao: 0,
  valores: { nome: "", email: "" },
};

/** Texto do botão enquanto envia e fora dele. */
export function textoDoBotao(modo: Modo, enviando: boolean): string {
  if (enviando) return "Enviando…";
  return modo === "criar" ? "Criar conta" : "Entrar";
}

export function FormularioDeEntrada({ modo }: { modo: Modo }) {
  const [estado, acao, enviando] = useActionState(pedirLinkDeEntrada, INICIAL);
  const resultado = estado.resultado;
  const area = useFocoNoResultado(estado.versao);

  if (resultado?.ok) {
    return (
      <div ref={area} role="status" className={estilos.enviado}>
        <p className={estilos.enviadoTitulo}>Confira seu e-mail</p>
        <p>
          Enviamos um link de entrada para{" "}
          <strong>{resultado.emailMascarado}</strong>. Abra a mensagem e toque
          no link para {modo === "criar" ? "criar sua conta" : "entrar"}.
        </p>
        <p className={estilos.dica}>
          Não chegou? Veja a caixa de spam ou{" "}
          {/* Recarrega a página para o formulário voltar vazio. */}
          <a href={`/entrar${modo === "criar" ? "?modo=criar" : ""}`}>
            peça outro link
          </a>
          .
        </p>
      </div>
    );
  }

  const erros = resultado?.erros ?? {};
  return (
    <form
      ref={area}
      key={estado.versao}
      action={acao}
      noValidate
      className={estilos.formulario}
      aria-busy={enviando || undefined}
    >
      <input type="hidden" name="modo" value={modo} />
      {erros.geral && <MensagemDeErro>{erros.geral}</MensagemDeErro>}
      {modo === "criar" && (
        <Campo
          id="nome"
          name="nome"
          rotulo="Nome"
          autoComplete="name"
          defaultValue={estado.valores.nome}
          erro={erros.nome}
        />
      )}
      <Campo
        id="email"
        name="email"
        type="email"
        rotulo="E-mail"
        autoComplete="email"
        inputMode="email"
        dica="Enviamos um link de entrada. Não há senha."
        defaultValue={estado.valores.email}
        erro={erros.email}
      />
      {resultado && !resultado.ok && resultado.contaExiste && (
        <p className={estilos.dica}>
          <Link href="/entrar">Entrar com uma conta que já existe</Link>
        </p>
      )}
      {resultado && !resultado.ok && resultado.semConta && (
        <p className={estilos.dica}>
          <Link href="/entrar?modo=criar">Criar uma conta</Link>
        </p>
      )}
      <Botao type="submit" disabled={enviando}>
        {textoDoBotao(modo, enviando)}
      </Botao>
    </form>
  );
}
