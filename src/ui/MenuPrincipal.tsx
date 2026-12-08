"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Papel } from "../access/papel";
import { itensDoMenu } from "./menu";
import estilos from "./Estrutura.module.css";

/**
 * Menu das telas internas. No celular abre e fecha por um botão; em telas largas
 * fica sempre aberto e o botão some (Estrutura.module.css).
 * `children` (o seletor de estabelecimento) entra entre o botão e a lista, para que a ordem
 * do Tab siga a ordem visual: botão "Menu", seletor, lista (WCAG 1.3.2 e 2.4.3).
 * Aberto, fecha com Escape e devolve o foco ao botão "Menu".
 * O item atual vem de `paginaAtual` (usada pela vitrine) ou, sem ela, do endereço da tela.
 */
export function MenuPrincipal({
  papel,
  paginaAtual,
  acaoSair,
  children,
}: {
  papel: Papel;
  paginaAtual?: string;
  acaoSair?: () => Promise<void>;
  children?: ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  const endereco = usePathname();
  const atualDaTela = paginaAtual ?? endereco;

  useEffect(() => {
    if (!aberto) return;
    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key !== "Escape") return;
      setAberto(false);
      botao.current?.focus();
    }
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  return (
    <>
      <button
        ref={botao}
        type="button"
        className={estilos.botaoMenu}
        aria-expanded={aberto}
        aria-controls="menu-principal"
        onClick={() => setAberto((a) => !a)}
      >
        <span aria-hidden="true" className={estilos.iconeMenu}>
          {aberto ? "✕" : "☰"}
        </span>
        Menu
      </button>
      {children}
      <nav
        id="menu-principal"
        aria-label="Menu principal"
        className={`${estilos.menu} ${aberto ? estilos.menuAberto : ""}`}
      >
        <ul className={estilos.itens}>
          {itensDoMenu(papel).map((item) => {
            const atual = item.href === atualDaTela;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={estilos.item}
                  aria-current={atual ? "page" : undefined}
                >
                  {item.rotulo}
                </Link>
              </li>
            );
          })}
          {acaoSair && (
            <li className={estilos.itemSair}>
              <form action={acaoSair}>
                <button type="submit" className={estilos.item}>
                  Sair
                </button>
              </form>
            </li>
          )}
        </ul>
      </nav>
    </>
  );
}
