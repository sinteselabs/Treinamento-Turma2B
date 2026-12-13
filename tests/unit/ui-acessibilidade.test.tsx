// @vitest-environment happy-dom
// Peças da revisão de acessibilidade (05-03, #29): estrutura das telas públicas e foco no
// resultado de um envio.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Carregando from "../../app/tom-da-ia/loading";
import { Esqueleto } from "../../app/painel/Esqueleto";
import { EstruturaPublica, LINKS_DE_ACESSO } from "../../src/ui";
import { useFocoNoResultado } from "../../src/ui/foco";

afterEach(cleanup);

describe("estrutura das telas públicas", () => {
  it("tem topo com a logo que leva ao início, navegação e conteúdo principal", () => {
    render(
      <EstruturaPublica navegacao={LINKS_DE_ACESSO}>
        <h1>Mesa10</h1>
      </EstruturaPublica>,
    );
    const topo = screen.getByRole("banner");
    expect(
      within(topo).getByRole("link", { name: "Mesa10, ir ao início" }),
    ).toHaveProperty("pathname", "/");
    const nav = within(topo).getByRole("navigation", { name: "Acesso" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((l) => l.textContent),
    ).toEqual(["Entrar", "Criar conta"]);
    expect(screen.getByRole("main").id).toBe("conteudo");
  });

  it("sem links, não tem região de navegação", () => {
    render(
      <EstruturaPublica>
        <h1>Convite</h1>
      </EstruturaPublica>,
    );
    expect(screen.getByRole("banner")).toBeTruthy();
    expect(screen.queryByRole("navigation")).toBeNull();
  });
});

function Formulario({
  versao,
  erro,
  sucesso,
}: {
  versao: number;
  erro?: boolean;
  sucesso?: boolean;
}) {
  const area = useFocoNoResultado(versao);
  return (
    <form ref={area} key={versao}>
      <label htmlFor="email">E-mail</label>
      <input id="email" aria-invalid={erro || undefined} />
      {erro && <p role="alert">E-mail inválido</p>}
      {sucesso && <p role="status">Enviado</p>}
      <button type="submit">Enviar</button>
    </form>
  );
}

describe("foco no resultado de um envio", () => {
  it("antes do primeiro envio, não move o foco", () => {
    render(<Formulario versao={0} sucesso />);
    expect(document.activeElement).toBe(document.body);
  });

  it("com erro num campo, o foco vai ao campo", () => {
    const { rerender } = render(<Formulario versao={0} />);
    rerender(<Formulario versao={1} erro />);
    expect(document.activeElement).toBe(screen.getByLabelText("E-mail"));
  });

  it("com sucesso, o foco vai ao aviso, que passa a aceitar foco", () => {
    const { rerender } = render(<Formulario versao={0} />);
    rerender(<Formulario versao={1} sucesso />);
    const aviso = screen.getByRole("status");
    expect(document.activeElement).toBe(aviso);
    expect(aviso.getAttribute("tabindex")).toBe("-1");
  });
});

describe("estados de carregamento", () => {
  it("o Painel diz em texto que está carregando as métricas", () => {
    render(<Esqueleto />);
    expect(screen.getByRole("status").textContent).toContain(
      "Carregando as métricas",
    );
  });

  it("o Tom da IA carrega com a lista ocupada e o texto", () => {
    render(<Carregando />);
    const [lista] = screen.getAllByRole("group");
    expect(lista.getAttribute("aria-busy")).toBe("true");
    expect(screen.getByRole("status").textContent).toContain(
      "Carregando os tons",
    );
  });
});
