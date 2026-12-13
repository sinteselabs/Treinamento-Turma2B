// Cenários do Google simulado (02-01), controlados pelos testes.
import { describe, expect, it } from "vitest";
import { todasAsAvaliacoesDesde } from "../../src/google/cliente";
import { ErroGoogle } from "../../src/google/erros";
import {
  CODIGO_SIMULADO,
  CONSENTIMENTO_SIMULADO,
  criarGoogleSimulado,
  LOCAL_SIMULADO,
} from "../../src/google/simulado";

const local = LOCAL_SIMULADO;
const desde = new Date(0);

async function conectado(opcoes?: { semDados?: boolean }) {
  const google = criarGoogleSimulado(opcoes);
  const url = google.enderecoDeConsentimento({
    state: "s1",
    redirectUri: "/volta",
  });
  expect(url).toBe(`${CONSENTIMENTO_SIMULADO}?state=s1&redirect_uri=%2Fvolta`);
  const tokens = await google.trocarCodigo({
    codigo: CODIGO_SIMULADO,
    redirectUri: "/volta",
  });
  return { google, acesso: tokens.acesso, renovacao: tokens.renovacao };
}

describe("Google simulado", () => {
  it("começa com avaliação nova, respondida e com e-mail descartado", async () => {
    const { google, acesso } = await conectado();
    const todas = await todasAsAvaliacoesDesde(google, acesso, {
      local,
      desde,
    });
    expect(todas.map((a) => a.id)).toEqual(["sim-1", "sim-2", "sim-3"]);
    expect(todas[1].respondidaPeloDono).toBe(true);
    expect(JSON.stringify(todas)).not.toContain("@");
  });

  it("código errado é recusado", async () => {
    const google = criarGoogleSimulado();
    await expect(
      google.trocarCodigo({ codigo: "outro", redirectUri: "/volta" }),
    ).rejects.toMatchObject({ tipo: "credencial-revogada" });
  });

  it("avaliação nova aparece desde a última busca", async () => {
    const { google, acesso } = await conectado();
    const ultimaBusca = new Date();
    google.cenario.adicionarAvaliacao({ reviewId: "nova", comment: "Oi" });
    const r = await google.listarAvaliacoes(acesso, {
      local,
      desde: ultimaBusca,
    });
    expect(r.avaliacoes.map((a) => a.id)).toEqual(["nova"]);
  });

  it("pagina as avaliações", async () => {
    const { google, acesso } = await conectado({ semDados: true });
    google.cenario.definirTamanhoDaPagina(2);
    for (let i = 1; i <= 5; i++) {
      google.cenario.adicionarAvaliacao({
        reviewId: `a${i}`,
        createTime: new Date(Date.UTC(2026, 11, i)).toISOString(),
      });
    }
    const p1 = await google.listarAvaliacoes(acesso, { local, desde });
    expect(p1.avaliacoes.map((a) => a.id)).toEqual(["a5", "a4"]);
    const p2 = await google.listarAvaliacoes(acesso, {
      local,
      desde,
      pagina: p1.proximaPagina!,
    });
    expect(p2.avaliacoes.map((a) => a.id)).toEqual(["a3", "a2"]);
    const todas = await todasAsAvaliacoesDesde(google, acesso, {
      local,
      desde,
    });
    expect(todas).toHaveLength(5);
  });

  it("lê a resposta do dono e publica uma nova", async () => {
    const { google, acesso } = await conectado();
    const ref = { local, avaliacao: "sim-1" };
    expect(await google.lerResposta(acesso, ref)).toBeNull();
    google.cenario.responderComoDono(ref, "Respondida no Google");
    expect((await google.lerResposta(acesso, ref))?.texto).toBe(
      "Respondida no Google",
    );
    await google.publicarResposta(acesso, { ...ref, texto: "Obrigado!" });
    expect((await google.lerResposta(acesso, ref))?.texto).toBe("Obrigado!");
  });

  it("credencial revogada", async () => {
    const { google, acesso, renovacao } = await conectado();
    google.cenario.revogar();
    await expect(google.renovarAcesso(renovacao)).rejects.toMatchObject({
      tipo: "credencial-revogada",
    });
    await expect(google.listarLocais(acesso)).rejects.toMatchObject({
      tipo: "credencial-revogada",
    });
  });

  it("#56: revogar pelo Mesa10 desfaz a conta inteira; nova autorização volta a valer", async () => {
    const { google, renovacao } = await conectado();
    await google.revogar(renovacao);
    await expect(google.renovarAcesso(renovacao)).rejects.toMatchObject({
      tipo: "credencial-revogada",
    });
    const novos = await google.trocarCodigo({
      codigo: CODIGO_SIMULADO,
      redirectUri: "/volta",
    });
    await expect(google.listarLocais(novos.acesso)).resolves.not.toHaveLength(
      0,
    );
  });

  it("falha temporária e limite de uso, depois volta", async () => {
    const { google, acesso } = await conectado();
    google.cenario.falharProximas("indisponivel");
    google.cenario.falharProximas("limite-de-uso");
    const e1 = await google.listarLocais(acesso).catch((e: ErroGoogle) => e);
    const e2 = await google.listarLocais(acesso).catch((e: ErroGoogle) => e);
    expect([(e1 as ErroGoogle).tipo, (e2 as ErroGoogle).tipo]).toEqual([
      "indisponivel",
      "limite-de-uso",
    ]);
    expect((e1 as ErroGoogle).temporario).toBe(true);
    expect(await google.listarLocais(acesso)).toHaveLength(1);
  });

  it("lentidão", async () => {
    const { google, acesso } = await conectado();
    google.cenario.atrasar(60);
    const inicio = Date.now();
    await google.listarLocais(acesso);
    expect(Date.now() - inicio).toBeGreaterThanOrEqual(50);
  });

  it("local inexistente é não encontrado; reiniciar volta ao início", async () => {
    const { google, acesso } = await conectado();
    await expect(
      google.listarAvaliacoes(acesso, {
        local: "accounts/x/locations/y",
        desde,
      }),
    ).rejects.toMatchObject({ tipo: "nao-encontrado" });
    google.cenario.revogar();
    google.cenario.reiniciar();
    await expect(google.listarLocais(acesso)).rejects.toMatchObject({
      tipo: "credencial-revogada",
    });
  });
});
