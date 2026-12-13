// Revisão de logs (05-02c, #26, #57): nenhum nome de autor, e-mail ou token sai em log.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { alertarEquipe, registrarIA } from "../../src/ai/registro";
import { registrar as registrarAuth } from "../../src/auth/registro";
import { registrar as registrarGoogle } from "../../src/google/redacao";

/** As únicas saídas de log; todas passam pela limpeza (src/logs/limpeza.ts). */
const SAIDAS_DE_LOG = [
  "src/auth/registro.ts",
  "src/google/redacao.ts",
  "src/ai/registro.ts",
];

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /\.tsx?$/.test(nome) ? [caminho.replaceAll("\\", "/")] : [];
  });
}

const SEGREDOS = [
  "ana.souza@gmail.com",
  "Ana Souza",
  "Adorei o atendimento",
  "ya29.token-de-acesso",
  "1//token-de-renovacao",
  "sk-ant-chave",
];

const dados = {
  email: "ana.souza@gmail.com",
  nome: "Ana Souza",
  nomeAutor: "Ana Souza",
  texto: "Adorei o atendimento",
  resposta: "Obrigado, Ana Souza!",
  token: "ya29.token-de-acesso",
  erro: "falhou para ana.souza@gmail.com com 1//token-de-renovacao",
  authorization: "Bearer sk-ant-chave",
  estabelecimento: "id-que-pode-sair",
};

describe("revisão de logs (05-02, #26)", () => {
  it("só os módulos de log escrevem no console", () => {
    const fora = [...arquivos("src"), ...arquivos("app")]
      .filter((f) => !SAIDAS_DE_LOG.includes(f))
      .filter((f) => /\bconsole\.\w+\(/.test(readFileSync(f, "utf8")));
    expect(fora).toEqual([]);
  });

  const saidas = {
    auth: (s: (l: string) => void) =>
      registrarAuth("evento de ana.souza@gmail.com", dados, s),
    google: (s: (l: string) => void) =>
      registrarGoogle("evento com ya29.token-de-acesso", dados, s),
    ia: (s: (l: string) => void) =>
      registrarIA("evento", dados as Record<string, string>, s),
    alerta: (s: (l: string) => void) =>
      alertarEquipe("evento", dados as Record<string, string>, s),
  };

  for (const [nome, escrever] of Object.entries(saidas)) {
    it(`${nome}: sem e-mail, nome, texto ou token; ids continuam`, () => {
      const linhas: string[] = [];
      escrever((l) => linhas.push(l));
      const linha = linhas.join("\n");
      for (const segredo of SEGREDOS) expect(linha).not.toContain(segredo);
      // Nem mascarado (#57): o domínio sozinho pode identificar a pessoa.
      expect(linha).not.toContain("@gmail.com");
      expect(linha).toContain("[e-mail oculto]");
      expect(linha).toContain("id-que-pode-sair");
    });
  }
});
