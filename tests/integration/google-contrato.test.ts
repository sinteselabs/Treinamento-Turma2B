// Testes de contrato do cliente do Google (02-01). O mesmo conjunto roda contra o
// simulado sempre e contra o Google real só manualmente, com GOOGLE_CONTRATO_REAL=1,
// GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET e GOOGLE_TESTE_RENOVACAO (token de renovação de
// uma conta de teste com ao menos um local). Nada aqui publica resposta no Google real.
import { describe, expect, it } from "vitest";
import {
  todasAsAvaliacoesDesde,
  type ClienteGoogle,
} from "../../src/google/cliente";
import {
  configuracaoGoogle,
  criarClienteReal,
} from "../../src/google/cliente-real";
import { ErroGoogle } from "../../src/google/erros";
import {
  criarGoogleSimulado,
  TOKEN_DE_RENOVACAO_SIMULADO,
} from "../../src/google/simulado";

const CAMPOS = [
  "data",
  "estrelas",
  "id",
  "nomeExibido",
  "respondidaPeloDono",
  "texto",
];

async function tipoDoErro(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    if (e instanceof ErroGoogle) return e.tipo;
    throw e;
  }
  return "sem erro";
}

function contrato(
  nome: string,
  criar: () => ClienteGoogle,
  renovacao: string,
  opcoes: { pular?: boolean } = {},
) {
  describe.skipIf(opcoes.pular)(`contrato do Google: ${nome}`, () => {
    async function preparar() {
      const cliente = criar();
      const { acesso, expiraEm } = await cliente.renovarAcesso(renovacao);
      expect(expiraEm.getTime()).toBeGreaterThan(Date.now());
      const locais = await cliente.listarLocais(acesso);
      expect(locais.length).toBeGreaterThan(0);
      return { cliente, acesso, local: locais[0].id };
    }

    it("monta o endereço de consentimento com o state recebido", () => {
      const url = criar().enderecoDeConsentimento({
        state: "estado-123",
        redirectUri: "http://localhost:3000/volta",
      });
      expect(new URL(url, "http://x").searchParams.get("state")).toBe(
        "estado-123",
      );
    });

    it("lista locais com id de conta e local", async () => {
      const { local } = await preparar();
      expect(local).toMatch(/^accounts\/[^/]+\/locations\/[^/]+$/);
    });

    it("avaliações saem só com os campos guardados, sem e-mail", async () => {
      const { cliente, acesso, local } = await preparar();
      const todas = await todasAsAvaliacoesDesde(cliente, acesso, {
        local,
        desde: new Date(0),
      });
      expect(new Set(todas.map((a) => a.id)).size).toBe(todas.length);
      for (const a of todas) {
        expect(Object.keys(a).sort()).toEqual(CAMPOS);
        expect(JSON.stringify(a)).not.toMatch(/@\S+\./);
        expect([1, 2, 3, 4, 5]).toContain(a.estrelas);
        expect(a.data).toBeInstanceOf(Date);
      }
    });

    it("nada desde uma data futura", async () => {
      const { cliente, acesso, local } = await preparar();
      const r = await cliente.listarAvaliacoes(acesso, {
        local,
        desde: new Date(Date.now() + 86_400_000),
      });
      expect(r).toEqual({ avaliacoes: [], listadas: 0, proximaPagina: null });
    });

    it("avaliação inexistente é não encontrado", async () => {
      const { cliente, acesso, local } = await preparar();
      expect(
        await tipoDoErro(
          cliente.lerResposta(acesso, { local, avaliacao: "nao-existe" }),
        ),
      ).toBe("nao-encontrado");
    });

    it("token inválido é credencial revogada", async () => {
      const cliente = criar();
      expect(await tipoDoErro(cliente.listarLocais("token-invalido"))).toBe(
        "credencial-revogada",
      );
      expect(
        await tipoDoErro(cliente.renovarAcesso("renovacao-invalida")),
      ).toBe("credencial-revogada");
    });
  });
}

contrato("simulado", () => criarGoogleSimulado(), TOKEN_DE_RENOVACAO_SIMULADO);

const configuracao = configuracaoGoogle();
contrato(
  "real",
  () => criarClienteReal(configuracao!),
  process.env.GOOGLE_TESTE_RENOVACAO ?? "",
  {
    pular:
      process.env.GOOGLE_CONTRATO_REAL !== "1" ||
      !configuracao ||
      !process.env.GOOGLE_TESTE_RENOVACAO,
  },
);
