import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { provedorSimuladoAtivo } from "../../src/auth/escolher";
import { usuarioAtual } from "../../src/auth/sessao";
import { estabelecimentosDoUsuario } from "../../src/auth/usuarios";
import type { Modo } from "../../src/auth/validacao";
import { banco } from "../../src/data/banco";
import { EstruturaPublica, MensagemDeErro, ROTAS } from "../../src/ui";
import { FormularioDeEntrada } from "./FormularioDeEntrada";
import estilos from "./entrar.module.css";

export const metadata: Metadata = { title: "Entrar · Mesa10" };

const AVISOS: Record<string, string> = {
  "link-invalido": "Este link de entrada não vale mais. Peça outro.",
  "sem-conta": "Não há conta com este e-mail. Crie uma conta.",
  "conta-divergente":
    "Não foi possível entrar com este e-mail. Fale com o suporte do Mesa10.",
};

/** "Entrar e criar conta" (docs/wireframes.md, UC-01 passo 1). */
export default async function Entrar({
  searchParams,
}: {
  searchParams: Promise<{ [chave: string]: string | string[] | undefined }>;
}) {
  const usuario = await usuarioAtual();
  if (usuario) {
    const lojas = await estabelecimentosDoUsuario(banco(), usuario.id);
    redirect(lojas.length ? ROTAS.painel : ROTAS.registrarEstabelecimento);
  }

  const busca = await searchParams;
  const modo: Modo = busca.modo === "criar" ? "criar" : "entrar";
  const aviso = typeof busca.erro === "string" ? AVISOS[busca.erro] : undefined;
  const simulado = provedorSimuladoAtivo() !== null;

  return (
    <EstruturaPublica className={estilos.pagina}>
      <div className={estilos.cartao}>
        <nav aria-label="Entrar ou criar conta" className={estilos.abas}>
          <Link
            href="/entrar"
            className={estilos.aba}
            aria-current={modo === "entrar" ? "page" : undefined}
          >
            Entrar
          </Link>
          <Link
            href="/entrar?modo=criar"
            className={estilos.aba}
            aria-current={modo === "criar" ? "page" : undefined}
          >
            Criar conta
          </Link>
        </nav>
        <h1>{modo === "criar" ? "Criar conta" : "Entrar"}</h1>
        {aviso && <MensagemDeErro>{aviso}</MensagemDeErro>}
        {busca.excluida === "1" && (
          <p role="status" className={estilos.dica}>
            Sua conta foi excluída.
          </p>
        )}
        {busca.saiu === "1" && (
          <p role="status" className={estilos.dica}>
            Você saiu da sua conta.
          </p>
        )}
        <FormularioDeEntrada key={modo} modo={modo} />
        {simulado && (
          <p className={estilos.simulado}>
            Ambiente de desenvolvimento: nenhum e-mail sai daqui. O link fica na{" "}
            <Link href="/dev/caixa-de-entrada">caixa de entrada simulada</Link>.
          </p>
        )}
      </div>
    </EstruturaPublica>
  );
}
