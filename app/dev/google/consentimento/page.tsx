import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { origemDaRequisicao } from "../../../../src/auth/sessao";
import { googleSimuladoAtivo } from "../../../../src/google/escolher";
import { CODIGO_SIMULADO } from "../../../../src/google/simulado";
import { Botao, EstruturaPublica } from "../../../../src/ui";
import estilos from "./consentimento.module.css";
import { retornoPermitido } from "./retorno";

export const metadata: Metadata = {
  title: "Consentimento do Google simulado · Mesa10",
  robots: { index: false },
};

function simuladoAtivo(): boolean {
  try {
    return googleSimuladoAtivo() !== null;
  } catch {
    return false; // sem configuração do Google em produção: também não existe
  }
}

/**
 * Tela de consentimento do Google simulado (02-01, 02-02). Só com MESA10_GOOGLE=simulado
 * ou em desenvolvimento sem o Google real; em produção, 404.
 */
export default async function ConsentimentoSimulado({
  searchParams,
}: {
  searchParams: Promise<{ [chave: string]: string | string[] | undefined }>;
}) {
  await connection();
  if (!simuladoAtivo()) notFound();
  const busca = await searchParams;
  const retorno = retornoPermitido(
    busca.redirect_uri,
    await origemDaRequisicao(),
  );
  const state = typeof busca.state === "string" ? busca.state : "";
  if (!retorno) notFound();

  return (
    <EstruturaPublica className={estilos.pagina}>
      <h1>Google simulado: autorizar o Mesa10?</h1>
      <p className={estilos.aviso}>
        Só existe em desenvolvimento e nos testes. Em produção, esta tela é a do
        Google.
      </p>
      <p>
        O Mesa10 quer ler as avaliações e publicar respostas nos perfis desta
        conta do Google Business Profile.
      </p>
      <div className={estilos.acoes}>
        <form method="get" action={retorno}>
          <input type="hidden" name="code" value={CODIGO_SIMULADO} />
          <input type="hidden" name="state" value={state} />
          <Botao type="submit">Permitir</Botao>
        </form>
        <form method="get" action={retorno}>
          <input type="hidden" name="error" value="access_denied" />
          <input type="hidden" name="state" value={state} />
          <Botao type="submit" variante="secundaria">
            Negar
          </Botao>
        </form>
      </div>
    </EstruturaPublica>
  );
}
