import type { Metadata } from "next";
import Link from "next/link";
import {
  provedorDeAutenticacao,
  provedorSimuladoAtivo,
} from "../../../../src/auth/escolher";
import { mascararEmail } from "../../../../src/auth/registro";
import { poteDaRequisicao } from "../../../../src/auth/sessao";
import { banco } from "../../../../src/data/banco";
import { situacaoDoConvite } from "../../../../src/invites/aceite";
import { VALIDADE_DO_CONVITE_DIAS } from "../../../../src/invites/regras";
import { Botao, EstruturaPublica, ROTAS } from "../../../../src/ui";
import estilos from "../../convites.module.css";
import { sairEVoltar } from "./acoes";
import { Continuar } from "./Continuar";

export const metadata: Metadata = {
  title: "Convite · Mesa10",
  robots: { index: false },
};

/** O que vê quem abriu um link de convite e ainda não está no Painel. */
export default async function SituacaoDoConvite({
  searchParams,
}: {
  searchParams: Promise<{ [chave: string]: string | string[] | undefined }>;
}) {
  const pedido = (await searchParams).codigo;
  const codigo = typeof pedido === "string" ? pedido : "";
  const sessao = await provedorDeAutenticacao().usuario(
    await poteDaRequisicao(),
  );
  const { passo, convite, temConta } = await situacaoDoConvite(
    banco(),
    sessao,
    codigo,
  );
  const para = convite ? mascararEmail(convite.email) : "";

  return (
    <EstruturaPublica className={estilos.pagina}>
      <h1>Convite</h1>
      {passo === "link-invalido" && (
        <p>
          Este link de convite não vale. Confira se ele foi copiado inteiro ou
          peça um novo convite.
        </p>
      )}
      {passo === "usado" && (
        <p>
          Este convite já foi usado. Se foi você,{" "}
          <Link href={ROTAS.painel}>abra o Painel</Link>.
        </p>
      )}
      {passo === "expirado" && (
        <p>
          Este convite expirou: ele vale por {VALIDADE_DO_CONVITE_DIAS} dias.
          Peça um novo a quem convidou você.
        </p>
      )}
      {passo === "outro-email" && (
        <>
          <p>
            Este convite foi enviado para {para}, e você entrou com outro
            e-mail. Saia e entre com o e-mail convidado.
          </p>
          <form action={sairEVoltar}>
            <input type="hidden" name="codigo" value={codigo} />
            <Botao type="submit">Sair e continuar</Botao>
          </form>
        </>
      )}
      {(passo === "entrar" ||
        passo === "informar-nome" ||
        passo === "aceitar") && (
        <>
          <p>
            Você recebeu um convite para ver as métricas de{" "}
            <strong>{convite?.estabelecimento}</strong>, enviado para {para}.
          </p>
          <Continuar
            codigo={codigo}
            pedirNome={
              passo === "informar-nome" || (passo === "entrar" && !temConta)
            }
            rotulo={
              passo === "entrar" ? "Receber link de entrada" : "Aceitar convite"
            }
          />
          {passo === "entrar" && provedorSimuladoAtivo() && (
            <p className={estilos.dica}>
              Ambiente de desenvolvimento: o link fica na{" "}
              <Link href="/dev/caixa-de-entrada">
                caixa de entrada simulada
              </Link>
              .
            </p>
          )}
        </>
      )}
    </EstruturaPublica>
  );
}
