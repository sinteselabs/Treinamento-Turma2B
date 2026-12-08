// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { marcacao } from "../../src/ui/EscolhaUnica";
import {
  AcessoNegado,
  Botao,
  BotoesDePeriodo,
  Campo,
  CartaoMetrica,
  EscolhaUnica,
  Grafico,
  Logo,
  MensagemDeErro,
  MensagemDeVazio,
  SeletorDeEstabelecimento,
} from "../../src/ui";

afterEach(cleanup);

describe("peças do design system", () => {
  it("botão: o texto é o nome e o tipo padrão não envia formulário", () => {
    render(<Botao>Salvar</Botao>);
    const botao = screen.getByRole("button", { name: "Salvar" });
    expect(botao).toHaveProperty("type", "button");
  });

  it("campo: rótulo dá o nome; dica e erro descrevem o campo", () => {
    render(
      <Campo
        id="email"
        rotulo="E-mail"
        dica="Usado para entrar."
        erro="E-mail incompleto."
      />,
    );
    const campo = screen.getByRole("textbox", { name: "E-mail" });
    expect(campo.getAttribute("aria-invalid")).toBe("true");
    expect(campo.getAttribute("aria-describedby")).toBe(
      "email-dica email-erro",
    );
    expect(screen.getByRole("alert").textContent).toContain(
      "E-mail incompleto.",
    );
  });

  it("campo sem erro não fica marcado como inválido", () => {
    render(<Campo id="nome" rotulo="Nome" />);
    const campo = screen.getByRole("textbox", { name: "Nome" });
    expect(campo.hasAttribute("aria-invalid")).toBe(false);
    expect(campo.hasAttribute("aria-describedby")).toBe(false);
  });

  it("cartão de métrica: rótulo nomeia a região; variação tem texto, não só cor", () => {
    render(
      <CartaoMetrica
        rotulo="Nota média"
        valor="4,3"
        variacao={{ sentido: "negativo", texto: "0,2 a menos" }}
      />,
    );
    const cartao = screen.getByRole("region", { name: "Nota média" });
    expect(cartao.textContent).toContain("4,3");
    expect(cartao.textContent).toContain("Queda: 0,2 a menos");
  });

  it("botões de período: grupo nomeado, escolha única, primeiro marcado", () => {
    render(<BotoesDePeriodo />);
    const grupo = screen.getByRole("group", { name: "Período" });
    const opcoes = within(grupo).getAllByRole("radio");
    expect(
      opcoes.map((o) => o.getAttribute("aria-label") ?? o.id),
    ).toHaveLength(3);
    expect(within(grupo).getByRole("radio", { name: "7 dias" })).toHaveProperty(
      "checked",
      true,
    );
    expect(new Set(opcoes.map((o) => o.getAttribute("name"))).size).toBe(1);
  });

  it("botões de período controlados marcam o valor dado", () => {
    render(<BotoesDePeriodo valor="30d" aoMudar={() => {}} />);
    expect(screen.getByRole("radio", { name: "30 dias" })).toHaveProperty(
      "checked",
      true,
    );
  });

  it("botões de período controlados: o clique avisa o pai e só muda quando ele muda o valor", () => {
    const aoMudar = vi.fn();
    const { rerender } = render(
      <BotoesDePeriodo valor="30d" aoMudar={aoMudar} />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "90 dias" }));
    expect(aoMudar).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("radio", { name: "30 dias" })).toHaveProperty(
      "checked",
      true,
    );
    rerender(<BotoesDePeriodo valor="90d" aoMudar={aoMudar} />);
    expect(screen.getByRole("radio", { name: "90 dias" })).toHaveProperty(
      "checked",
      true,
    );
  });

  it("botões de período não controlados: marcam o valor inicial e mudam sozinhos", () => {
    const aoMudar = vi.fn();
    render(<BotoesDePeriodo valorInicial="90d" aoMudar={aoMudar} />);
    expect(screen.getByRole("radio", { name: "90 dias" })).toHaveProperty(
      "checked",
      true,
    );
    fireEvent.click(screen.getByRole("radio", { name: "7 dias" }));
    expect(aoMudar).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("radio", { name: "7 dias" })).toHaveProperty(
      "checked",
      true,
    );
  });

  it("marcacao: com valor é controlada; sem valor usa o valor inicial", () => {
    expect(marcacao("a", "a", "b", undefined)).toMatchObject({
      checked: true,
    });
    expect(marcacao("b", "a", "b", undefined)).toMatchObject({
      checked: false,
    });
    // Controlado sem aoMudar ganha um onChange vazio, para o React não avisar.
    expect(typeof marcacao("a", "a", undefined, undefined).onChange).toBe(
      "function",
    );
    const solto = marcacao("b", undefined, "b", undefined);
    expect(solto).toEqual({ defaultChecked: true, onChange: undefined });
    expect("checked" in solto).toBe(false);
  });

  it("escolha única: legenda nomeia o grupo e a descrição descreve a opção", () => {
    render(
      <EscolhaUnica
        legenda="Tom da IA"
        nome="tom"
        valorInicial="formal"
        opcoes={[
          { valor: "cordial", rotulo: "Cordial" },
          { valor: "formal", rotulo: "Formal", descricao: "Objetivo." },
        ]}
      />,
    );
    screen.getByRole("group", { name: "Tom da IA" });
    const formal = screen.getByRole("radio", { name: "Formal" });
    expect(formal).toHaveProperty("checked", true);
    expect(formal.getAttribute("aria-describedby")).toBe(
      "tom-formal-descricao",
    );
    // O nome vem só do <label>, sem aria-labelledby repetindo o rótulo.
    expect(formal.hasAttribute("aria-labelledby")).toBe(false);
    expect(document.querySelector('label[for="tom-formal"]')?.textContent).toBe(
      "Formal",
    );
  });

  it("escolha única: clicar no rótulo marca a opção", () => {
    render(
      <EscolhaUnica
        legenda="Tom da IA"
        nome="tom"
        valorInicial="formal"
        opcoes={[
          { valor: "cordial", rotulo: "Cordial" },
          { valor: "formal", rotulo: "Formal" },
        ]}
      />,
    );
    fireEvent.click(screen.getByText("Cordial"));
    expect(screen.getByRole("radio", { name: "Cordial" })).toHaveProperty(
      "checked",
      true,
    );
  });

  it("seletor de estabelecimento: combobox nomeado com as lojas", () => {
    render(
      <SeletorDeEstabelecimento
        estabelecimentos={[
          { id: "a", nome: "Loja A" },
          { id: "b", nome: "Loja B" },
        ]}
        valorInicial="b"
      />,
    );
    const seletor = screen.getByRole("combobox", { name: "Estabelecimento" });
    expect(within(seletor).getAllByRole("option")).toHaveLength(2);
    expect(seletor).toHaveProperty("value", "b");
  });

  it("mensagem de erro é anunciada e diz 'Erro', não só pela cor", () => {
    render(<MensagemDeErro>Falhou.</MensagemDeErro>);
    expect(screen.getByRole("alert").textContent).toContain("Erro: Falhou.");
  });

  it("mensagem de vazio é um status com título", () => {
    render(
      <MensagemDeVazio titulo="Nada por aqui">Tente depois.</MensagemDeVazio>,
    );
    expect(screen.getByRole("status").textContent).toContain("Nada por aqui");
  });

  it("acesso negado: título e caminho de volta", () => {
    render(<AcessoNegado />);
    screen.getByRole("heading", { level: 1, name: "Acesso negado" });
    expect(
      screen
        .getByRole("link", { name: "Voltar ao início" })
        .getAttribute("href"),
    ).toBe("/");
  });

  it("gráfico: figura nomeada, desenho escondido e tabela com os mesmos dados", () => {
    render(
      <Grafico
        titulo="Avaliações por estrelas"
        colunaRotulo="Estrelas"
        colunaValor="Avaliações"
        linhas={[
          { rotulo: "5 estrelas", valor: 10 },
          { rotulo: "1 estrela", valor: 2 },
        ]}
      />,
    );
    screen.getByRole("figure", { name: "Avaliações por estrelas" });
    const tabela = screen.getByRole("table", {
      name: "Avaliações por estrelas",
      hidden: true,
    });
    const linhas = within(tabela).getAllByRole("row", { hidden: true });
    expect(linhas.map((l) => l.textContent)).toEqual([
      "EstrelasAvaliações",
      "5 estrelas10",
      "1 estrela2",
    ]);
    expect(screen.getByText("Ver os dados em tabela").tagName).toBe("SUMMARY");
  });

  it("logo: com nome mostra o texto; sozinha tem nome acessível", () => {
    const { container, rerender } = render(<Logo />);
    // O "10" fica num span próprio, mas o texto lido continua "Mesa10".
    expect(container.textContent).toBe("Mesa10");
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    rerender(<Logo comNome={false} />);
    screen.getByRole("img", { name: "Mesa10" });
  });
});
