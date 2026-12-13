// Itens do menu das telas internas e quem vê cada um (FR-12, docs/wireframes.md).
// Esconder um item não protege a tela: cada rota chama exigirAcesso (src/access/).
import type { Papel } from "../access/papel";

export type ItemDoMenu = { rotulo: string; href: string; somenteRoot: boolean };

/** Endereços das telas internas. As telas são criadas pelas suas tarefas. */
export const ROTAS = {
  painel: "/painel",
  tomDaIa: "/tom-da-ia",
  convites: "/convites",
  registrarEstabelecimento: "/estabelecimentos/novo",
  conta: "/conta",
} as const;

export const ITENS_DO_MENU: ItemDoMenu[] = [
  { rotulo: "Painel", href: ROTAS.painel, somenteRoot: false },
  { rotulo: "Tom da IA", href: ROTAS.tomDaIa, somenteRoot: true },
  { rotulo: "Convites", href: ROTAS.convites, somenteRoot: true },
  {
    rotulo: "Registrar estabelecimento",
    href: ROTAS.registrarEstabelecimento,
    somenteRoot: true,
  },
  // Exclusão de conta e de estabelecimento (05-02): para todos os papéis.
  { rotulo: "Minha conta", href: ROTAS.conta, somenteRoot: false },
];

/** O convidado vê só o Painel (05-01) e Minha conta (05-02). */
export function itensDoMenu(papel: Papel): ItemDoMenu[] {
  return ITENS_DO_MENU.filter((item) => papel === "root" || !item.somenteRoot);
}
