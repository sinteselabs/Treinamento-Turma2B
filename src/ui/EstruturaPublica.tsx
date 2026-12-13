import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./Logo";
import estilos from "./EstruturaPublica.module.css";

export type LinkPublico = { rotulo: string; href: string };

/** Links de quem ainda não entrou: a página inicial e a caixa simulada os mostram. */
export const LINKS_DE_ACESSO: LinkPublico[] = [
  { rotulo: "Entrar", href: "/entrar" },
  { rotulo: "Criar conta", href: "/entrar?modo=criar" },
];

/**
 * Estrutura das telas sem o menu interno (início, Entrar, aceitar convite e as telas de
 * desenvolvimento): topo com a logo (região banner), navegação quando houver para onde ir e
 * o conteúdo (região main). O leitor de tela encontra as mesmas regiões das telas internas.
 */
export function EstruturaPublica({
  navegacao,
  className,
  children,
}: {
  navegacao?: LinkPublico[];
  /** Classe do conteúdo, quando a tela tem largura e espaçamento próprios. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <>
      <header className={estilos.topo}>
        <Link
          href="/"
          className={estilos.marca}
          aria-label="Mesa10, ir ao início"
        >
          <Logo />
        </Link>
        {navegacao && (
          <nav aria-label="Acesso">
            <ul className={estilos.itens}>
              {navegacao.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={estilos.item}>
                    {link.rotulo}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
      <main id="conteudo" className={className ?? estilos.conteudo}>
        {children}
      </main>
    </>
  );
}
