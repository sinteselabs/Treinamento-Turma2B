import { describe, expect, it } from "vitest";
import { primeiroNome, trocarNome } from "../../src/ai/nome";

describe("primeiro nome do autor (03-03)", () => {
  it.each([
    ["Ana", "Ana"],
    ["Ana Souza", "Ana"],
    ["Maria José da Silva", "Maria"],
    ["  joão   pedro ", "João"],
    ["MARIA", "Maria"],
    ["McDonald Silva", "McDonald"],
    ["D'Ávila", "D'Ávila"],
    ["Ana-Clara Reis", "Ana-Clara"],
    ["Pedro 🍕", "Pedro"],
    ["🍕 Pedro", "Pedro"],
    ["😀Bia😀", "Bia"],
    ["J. Pedro", "Pedro"],
    ["Dr. João", "João"],
    ["Dra. Ana Souza", "Ana"],
    ["SR. PEDRO", "Pedro"],
    ["Professora Maria", "Maria"],
    ["Doutór Carlos", "Carlos"],
    ["Dona Neide", "Neide"],
  ])("%j vira %j", (nome, esperado) => {
    expect(primeiroNome(nome)).toBe(esperado);
  });

  it.each([
    [null],
    [""],
    ["   "],
    ["J."],
    ["J. P."],
    ["🍕🍕"],
    ["123"],
    ["carla@exemplo.com"],
    ["Dr."],
    ["Dra. J."],
    ["Doutor"],
  ])("%j não tem nome utilizável", (nome) => {
    expect(primeiroNome(nome)).toBeNull();
  });
});

describe("troca de [nome] (03-03)", () => {
  it("com nome, troca todas as ocorrências", () => {
    expect(trocarNome("Olá, [nome]! Volte logo, [nome].", "Ana")).toBe(
      "Olá, Ana! Volte logo, Ana.",
    );
  });

  it.each([
    ["Olá, [nome]! Muito obrigado.", "Olá! Muito obrigado."],
    ["Obrigado, [nome], pela visita.", "Obrigado pela visita."],
    ["Obrigado pela visita, [nome].", "Obrigado pela visita."],
    ["[nome], adoramos sua visita!", "Adoramos sua visita!"],
    ["Olá [nome], tudo bem?", "Olá, tudo bem?"],
    ["Que bom! [nome], volte sempre.", "Que bom! Volte sempre."],
    ["Obrigado [nome] pela nota.", "Obrigado pela nota."],
    ["Olá, [nome]", "Olá"],
    ["Olá, [nome]!\n[nome], obrigado.", "Olá!\nObrigado."],
  ])("sem nome: %j vira %j", (texto, esperado) => {
    const r = trocarNome(texto, null);
    expect(r).toBe(esperado);
    expect(r).not.toContain("[nome]");
  });

  it("texto sem o marcador fica igual", () => {
    expect(trocarNome("Muito obrigado!", null)).toBe("Muito obrigado!");
    expect(trocarNome("Muito obrigado!", "Ana")).toBe("Muito obrigado!");
  });
});
