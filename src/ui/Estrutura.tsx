import Link from "next/link";
import type { ReactNode } from "react";
import type { Papel } from "../access/exigirAcesso";
import { Botao } from "./Botao";
import { Logo } from "./Logo";
import { MenuPrincipal } from "./MenuPrincipal";
import { ROTAS } from "./menu";
import {
  SeletorDeEstabelecimento,
  type EstabelecimentoDoSeletor,
} from "./SeletorDeEstabelecimento";
import estilos from "./Estrutura.module.css";

type Props = {
  /** Estabelecimentos que o usuário pode abrir. */
  estabelecimentos: EstabelecimentoDoSeletor[];
  /** Id do estabelecimento aberto; ausente para quem ainda não tem estabelecimento. */
  estabelecimentoAtual?: string;
  /** Papel do usuário no estabelecimento aberto: decide o menu. */
  papel: Papel;
  /** Endereço da tela, para marcar o item atual do menu. */
  paginaAtual?: string;
  /** Ação de servidor que encerra a sessão; com ela, o menu ganha "Sair". */
  acaoSair?: () => Promise<void>;
  children: ReactNode;
};

/**
 * Estrutura comum das telas internas: topo com logo, seletor de estabelecimento e menu.
 * Trocar de estabelecimento é um formulário GET para a própria tela, com botão "Abrir" (parâmetro
 * `estabelecimento`): funciona sem JavaScript e não muda de tela só por escolher na lista
 * (WCAG 3.2.2). A ordem no código (logo, botão "Menu", seletor, menu) é a ordem visual, a do Tab.
 */
export function Estrutura({
  estabelecimentos,
  estabelecimentoAtual,
  papel,
  paginaAtual,
  acaoSair,
  children,
}: Props) {
  const atual = estabelecimentos.find((e) => e.id === estabelecimentoAtual);
  return (
    <div className={estilos.estrutura}>
      <a href="#conteudo" className={estilos.pular}>
        Pular para o conteúdo
      </a>
      <header className={estilos.topo}>
        <Link
          href={ROTAS.painel}
          className={estilos.marca}
          aria-label="Mesa10, ir ao Painel"
        >
          <Logo />
        </Link>
        <MenuPrincipal
          papel={papel}
          paginaAtual={paginaAtual}
          acaoSair={acaoSair}
        >
          {estabelecimentos.length > 1 ? (
            <form method="get" className={estilos.troca}>
              <SeletorDeEstabelecimento
                estabelecimentos={estabelecimentos}
                valorInicial={estabelecimentoAtual}
              />
              <Botao type="submit" variante="secundaria">
                Abrir
              </Botao>
            </form>
          ) : atual ? (
            <p className={estilos.unico}>
              <span className={estilos.unicoRotulo}>Estabelecimento</span>
              <span>{atual.nome}</span>
            </p>
          ) : null}
        </MenuPrincipal>
      </header>
      <main id="conteudo" tabIndex={-1} className={estilos.conteudo}>
        {children}
      </main>
    </div>
  );
}
