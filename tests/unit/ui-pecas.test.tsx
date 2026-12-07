// @vitest-environment happy-dom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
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
