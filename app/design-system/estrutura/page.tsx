import type { Metadata } from "next";
import Link from "next/link";
import {
  CartaoMetrica,
  Estrutura,
  MensagemDeVazio,
  ROTAS,
} from "../../../src/ui";
import estilos from "../page.module.css";

export const metadata: Metadata = {
  title: "Estrutura das telas · Mesa10",
  robots: { index: false },
};

// Dados inventados, só para mostrar a estrutura.
const lojas = [
  { id: "loja-centro", nome: "Restaurante Centro" },
  { id: "loja-praia", nome: "Quiosque da Praia" },
];

const CAMINHO = "/design-system/estrutura";

/**
 * Vitrine da estrutura das telas internas. `?papel=convidado` mostra o menu do convidado;
 * `?lojas=1` mostra quem tem um só estabelecimento (sem seletor).
 */
export default async function DemonstracaoDaEstrutura({
  searchParams,
}: {
  searchParams: Promise<{ [chave: string]: string | string[] | undefined }>;
}) {
  const busca = await searchParams;
  const papel = busca.papel === "convidado" ? "convidado" : "root";
  const disponiveis = busca.lojas === "1" ? lojas.slice(0, 1) : lojas;
  const escolhida = disponiveis.find((l) => l.id === busca.estabelecimento);
  const atual = escolhida ?? disponiveis[0];
  const outro = papel === "root" ? "convidado" : "root";

  return (
    <Estrutura
      estabelecimentos={disponiveis}
      estabelecimentoAtual={atual.id}
      papel={papel}
      paginaAtual={ROTAS.painel}
    >
      <h1>Painel</h1>
      <p className={estilos.aviso}>
        Demonstração da estrutura, vista como{" "}
        <strong>{papel === "root" ? "root" : "convidado"}</strong> em{" "}
        <strong>{atual.nome}</strong>.{" "}
        <Link href={`${CAMINHO}?papel=${outro}`}>
          Ver como {outro === "root" ? "root" : "convidado"}
        </Link>
      </p>
      <div className={estilos.grade}>
        <CartaoMetrica rotulo="Total de comentários" valor="71" />
        <CartaoMetrica rotulo="Respondidos" valor="68" />
      </div>
      <MensagemDeVazio titulo="O conteúdo de cada tela vem na sua tarefa">
        Esta página mostra só o topo, o seletor e o menu.
      </MensagemDeVazio>
    </Estrutura>
  );
}
