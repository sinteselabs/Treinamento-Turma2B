import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { provedorSimuladoAtivo } from "../../../src/auth/escolher";
import {
  EstruturaPublica,
  LINKS_DE_ACESSO,
  MensagemDeVazio,
} from "../../../src/ui";
import estilos from "./caixa.module.css";

export const metadata: Metadata = {
  title: "Caixa de entrada simulada · Mesa10",
  robots: { index: false },
};

/** Só com o provedor simulado: mostra os "e-mails" de entrada, que não saem do servidor. */
export default async function CaixaDeEntrada() {
  await connection();
  const simulado = provedorSimuladoAtivo();
  if (!simulado) notFound();
  const mensagens = simulado.caixaDeEntrada();

  return (
    <EstruturaPublica navegacao={LINKS_DE_ACESSO} className={estilos.pagina}>
      <h1>Caixa de entrada simulada</h1>
      <p className={estilos.aviso}>
        Só existe em desenvolvimento e nos testes. Em produção, o link chega por
        e-mail.
      </p>
      {mensagens.length === 0 ? (
        <MensagemDeVazio titulo="Nenhuma mensagem">
          Peça um link em Entrar ou Criar conta.
        </MensagemDeVazio>
      ) : (
        <ul className={estilos.lista}>
          {mensagens.map((m) => (
            <li key={m.link} className={estilos.mensagem}>
              <p className={estilos.para}>
                Para <strong>{m.para}</strong> ·{" "}
                {m.enviadaEm.toLocaleTimeString("pt-BR")}
              </p>
              <p>{m.assunto}</p>
              <a href={m.link} className={estilos.link}>
                Entrar no Mesa10 ({m.para})
              </a>
            </li>
          ))}
        </ul>
      )}
    </EstruturaPublica>
  );
}
