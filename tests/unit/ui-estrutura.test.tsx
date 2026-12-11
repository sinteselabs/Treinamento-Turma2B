// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Estrutura, ITENS_DO_MENU, ROTAS, itensDoMenu } from "../../src/ui";

// Endereço da tela que usePathname() devolve nos testes.
const navegacao = vi.hoisted(() => ({ endereco: null as string | null }));
vi.mock("next/navigation", () => ({ usePathname: () => navegacao.endereco }));

afterEach(() => {
  cleanup();
  navegacao.endereco = null;
});

const lojas = [
  { id: "a", nome: "Loja A" },
  { id: "b", nome: "Loja B" },
];

function nomesDoMenu() {
  const menu = screen.getByRole("navigation", { name: "Menu principal" });
  return within(menu)
    .getAllByRole("link", { hidden: true })
    .map((l) => l.textContent);
}

describe("menu por papel", () => {
  it("o root vê todos os itens", () => {
    expect(itensDoMenu("root").map((i) => i.rotulo)).toEqual([
      "Painel",
      "Tom da IA",
      "Convites",
      "Registrar estabelecimento",
      "Minha conta",
    ]);
  });

  it("o convidado vê só o Painel e Minha conta", () => {
    const rotulos = itensDoMenu("convidado").map((i) => i.rotulo);
    expect(rotulos).toEqual(["Painel", "Minha conta"]);
    expect(rotulos).not.toContain("Tom da IA");
    expect(rotulos).not.toContain("Convites");
  });

  it("só o Painel e Minha conta são de todos; o resto é do root", () => {
    expect(
      ITENS_DO_MENU.filter((i) => i.somenteRoot).map((i) => i.href),
    ).toEqual([ROTAS.tomDaIa, ROTAS.convites, ROTAS.registrarEstabelecimento]);
  });
});

describe("estrutura das telas", () => {
  it("tem topo, logo que leva ao Painel, menu e conteúdo principal", () => {
    render(
      <Estrutura estabelecimentos={lojas} estabelecimentoAtual="a" papel="root">
        <h1>Conteúdo</h1>
      </Estrutura>,
    );
    screen.getByRole("banner");
    expect(
      screen
        .getByRole("link", { name: "Mesa10, ir ao Painel" })
        .getAttribute("href"),
    ).toBe(ROTAS.painel);
    expect(screen.getByRole("main").textContent).toContain("Conteúdo");
    expect(
      screen
        .getByRole("link", { name: "Pular para o conteúdo" })
        .getAttribute("href"),
    ).toBe("#conteudo");
  });

  it("o menu do root na estrutura mostra os 5 itens", () => {
    render(
      <Estrutura estabelecimentos={lojas} estabelecimentoAtual="a" papel="root">
        <p>x</p>
      </Estrutura>,
    );
    expect(nomesDoMenu()).toEqual([
      "Painel",
      "Tom da IA",
      "Convites",
      "Registrar estabelecimento",
      "Minha conta",
    ]);
  });

  it("o menu do convidado na estrutura mostra o Painel e Minha conta", () => {
    render(
      <Estrutura
        estabelecimentos={lojas}
        estabelecimentoAtual="a"
        papel="convidado"
      >
        <p>x</p>
      </Estrutura>,
    );
    expect(nomesDoMenu()).toEqual(["Painel", "Minha conta"]);
  });

  it("marca a tela atual com aria-current", () => {
    render(
      <Estrutura
        estabelecimentos={lojas}
        estabelecimentoAtual="a"
        papel="root"
        paginaAtual={ROTAS.convites}
      >
        <p>x</p>
      </Estrutura>,
    );
    const atual = screen.getByRole("link", { name: "Convites", hidden: true });
    expect(atual.getAttribute("aria-current")).toBe("page");
    expect(
      screen
        .getByRole("link", { name: "Painel", hidden: true })
        .hasAttribute("aria-current"),
    ).toBe(false);
  });

  it("o botão Menu abre e fecha o menu e diz se está aberto", () => {
    render(
      <Estrutura estabelecimentos={lojas} estabelecimentoAtual="a" papel="root">
        <p>x</p>
      </Estrutura>,
    );
    const botao = screen.getByRole("button", { name: "Menu" });
    expect(botao.getAttribute("aria-expanded")).toBe("false");
    expect(botao.getAttribute("aria-controls")).toBe("menu-principal");
    fireEvent.click(botao);
    expect(botao.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(botao);
    expect(botao.getAttribute("aria-expanded")).toBe("false");
  });

  it("sem paginaAtual, marca o item pelo endereço da tela", () => {
    navegacao.endereco = ROTAS.tomDaIa;
    render(
      <Estrutura estabelecimentos={lojas} estabelecimentoAtual="a" papel="root">
        <p>x</p>
      </Estrutura>,
    );
    const atual = screen.getByRole("link", { name: "Tom da IA", hidden: true });
    expect(atual.getAttribute("aria-current")).toBe("page");
    expect(
      screen
        .getByRole("link", { name: "Painel", hidden: true })
        .hasAttribute("aria-current"),
    ).toBe(false);
  });

  it("paginaAtual vale mais que o endereço da tela", () => {
    navegacao.endereco = ROTAS.tomDaIa;
    render(
      <Estrutura
        estabelecimentos={lojas}
        estabelecimentoAtual="a"
        papel="root"
        paginaAtual={ROTAS.painel}
      >
        <p>x</p>
      </Estrutura>,
    );
    expect(
      screen
        .getByRole("link", { name: "Painel", hidden: true })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      screen
        .getByRole("link", { name: "Tom da IA", hidden: true })
        .hasAttribute("aria-current"),
    ).toBe(false);
  });

  it("Escape fecha o menu aberto e devolve o foco ao botão Menu", () => {
    render(
      <Estrutura estabelecimentos={lojas} estabelecimentoAtual="a" papel="root">
        <p>x</p>
      </Estrutura>,
    );
    const botao = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(botao);
    const painel = screen.getByRole("link", { name: "Painel", hidden: true });
    painel.focus();
    fireEvent.keyDown(painel, { key: "Escape" });
    expect(botao.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(botao);
  });

  it("outras teclas não fecham o menu", () => {
    render(
      <Estrutura estabelecimentos={lojas} estabelecimentoAtual="a" papel="root">
        <p>x</p>
      </Estrutura>,
    );
    const botao = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(botao);
    fireEvent.keyDown(document.body, { key: "Enter" });
    expect(botao.getAttribute("aria-expanded")).toBe("true");
  });

  // acaoSair e o botão "Sair" vieram da 01-04 (#9), não da 01-03.
  it("com acaoSair, o menu tem o botão Sair num formulário", () => {
    const sair = vi.fn(async () => {});
    render(
      <Estrutura
        estabelecimentos={lojas}
        estabelecimentoAtual="a"
        papel="convidado"
        acaoSair={sair}
      >
        <p>x</p>
      </Estrutura>,
    );
    const menu = screen.getByRole("navigation", { name: "Menu principal" });
    const botaoSair = within(menu).getByRole("button", {
      name: "Sair",
      hidden: true,
    });
    expect(botaoSair.getAttribute("type")).toBe("submit");
    expect(botaoSair.closest("form")).not.toBeNull();
  });

  it("sem acaoSair, o menu não tem Sair", () => {
    render(
      <Estrutura estabelecimentos={lojas} estabelecimentoAtual="a" papel="root">
        <p>x</p>
      </Estrutura>,
    );
    expect(
      screen.queryByRole("button", { name: "Sair", hidden: true }),
    ).toBeNull();
  });

  it("com mais de um estabelecimento, troca por seletor e botão Abrir", () => {
    render(
      <Estrutura estabelecimentos={lojas} estabelecimentoAtual="b" papel="root">
        <p>x</p>
      </Estrutura>,
    );
    const seletor = screen.getByRole("combobox", { name: "Estabelecimento" });
    expect(seletor).toHaveProperty("value", "b");
    expect(seletor.getAttribute("name")).toBe("estabelecimento");
    const abrir = screen.getByRole("button", { name: "Abrir" });
    expect(abrir.getAttribute("type")).toBe("submit");
    expect(abrir.closest("form")?.getAttribute("method")).toBe("get");
  });

  it("com um só estabelecimento, mostra o nome sem seletor", () => {
    render(
      <Estrutura
        estabelecimentos={lojas.slice(0, 1)}
        estabelecimentoAtual="a"
        papel="root"
      >
        <p>x</p>
      </Estrutura>,
    );
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("banner").textContent).toContain("Loja A");
  });
});
