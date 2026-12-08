// Reconexão de estabelecimento desconectado (02-02, #12) contra o Google simulado.
import pg from "pg";
import { describe, expect, it } from "vitest";
import { guardarCredencial, lerCredencial } from "../../src/data/credenciais";
import type { Banco } from "../../src/establishments/conexao";
import { registrarEstabelecimento } from "../../src/establishments/registro";
import {
  LOCAL_SIMULADO,
  TOKEN_DE_RENOVACAO_SIMULADO,
} from "../../src/google/simulado";
import { prepararOAuth, SEGUNDO_LOCAL } from "./oauth-cenario";

const ANTIGA = "renovacao-antiga";

describe("reconexão de estabelecimento desconectado (Google simulado)", () => {
  const t = prepararOAuth();

  /** Um estabelecimento do dono, desconectado, com a credencial antiga. */
  async function desconectado(): Promise<string> {
    const r = await t.registrar(await t.conectar());
    const id = (r as { estabelecimentoId: string }).estabelecimentoId;
    await guardarCredencial(t.client, id, ANTIGA);
    await t.client.query(
      "update credenciais_google set atualizada_em = '2000-01-01'",
    );
    await t.client.query(
      "update estabelecimentos set situacao = 'desconectado'",
    );
    return id;
  }

  function reconectar(
    pendenteId: string,
    alvo: string | null,
    p: { usuarioId?: string; perfil?: string; banco?: Banco } = {},
  ) {
    return registrarEstabelecimento(p.banco ?? t.client, t.google, {
      usuarioId: p.usuarioId ?? t.dono,
      pendenteId,
      perfil: p.perfil ?? LOCAL_SIMULADO,
      reconectar: alvo,
    });
  }

  async function estado(id: string) {
    const { rows } = await t.client.query(
      `select e.situacao, c.atualizada_em > '2000-01-01' as trocada
         from estabelecimentos e
         join credenciais_google c on c.estabelecimento_id = e.id
        where e.id = $1`,
      [id],
    );
    return { ...rows[0], credencial: await lerCredencial(t.client, id) };
  }

  const NADA_MUDOU = {
    situacao: "desconectado",
    trocada: false,
    credencial: ANTIGA,
  };

  it("troca a credencial antiga pela nova e volta a conectado", async () => {
    const id = await desconectado();
    const r = await reconectar(await t.conectar(), id);
    expect(r).toEqual({ ok: true, estabelecimentoId: id, novo: false });
    expect(await estado(id)).toEqual({
      situacao: "conectado",
      trocada: true,
      credencial: TOKEN_DE_RENOVACAO_SIMULADO,
    });
    expect(await t.contar("estabelecimentos")).toBe(1);
    expect(await t.contar("acessos")).toBe(1);
    expect(JSON.stringify(r)).not.toMatch(/simulado-(acesso|renovacao)/);
  });

  it("pelo fluxo comum, escolher o perfil desconectado também reconecta", async () => {
    const id = await desconectado();
    expect(await reconectar(await t.conectar(), null)).toMatchObject({
      ok: true,
      estabelecimentoId: id,
    });
    expect((await estado(id)).situacao).toBe("conectado");
  });

  it("outro perfil: recusa, nada muda, e a conexão segue para escolher o certo", async () => {
    const id = await desconectado();
    t.google.cenario.adicionarAvaliacao({ reviewId: "x" }, SEGUNDO_LOCAL);
    const pendenteId = await t.conectar();
    expect(await reconectar(pendenteId, id, { perfil: SEGUNDO_LOCAL })).toEqual(
      { ok: false, motivo: "perfil-diferente" },
    );
    expect(await estado(id)).toEqual(NADA_MUDOU);
    expect(await t.contar("estabelecimentos")).toBe(1);
    expect(await reconectar(pendenteId, id)).toMatchObject({ ok: true });
  });

  it("o convidado é recusado e nada muda", async () => {
    const id = await desconectado();
    const convidado = await t.novoUsuario();
    await t.client.query(
      `insert into acessos (usuario_id, estabelecimento_id, papel)
       values ($1, $2, 'convidado')`,
      [convidado, id],
    );
    const pendenteId = await t.conectar(convidado);
    const comum = { usuarioId: convidado };
    expect(await reconectar(pendenteId, id, comum)).toEqual({
      ok: false,
      motivo: "reconexao-negada",
    });
    expect(await reconectar(pendenteId, null, comum)).toEqual({
      ok: false,
      motivo: "perfil-de-outra-conta",
    });
    expect(await estado(id)).toEqual(NADA_MUDOU);
  });

  describe("credencial recusada pelo Google: nada muda", () => {
    it("na troca do código", async () => {
      const id = await desconectado();
      const { pendenteId, state } = await t.iniciar();
      t.google.cenario.falharProximas("credencial-revogada");
      expect(
        await t.retorno(t.dono, pendenteId, {
          state,
          codigo: "simulado-codigo",
        }),
      ).toEqual({ ok: false, motivo: "acesso-falhou" });
      expect(await reconectar(pendenteId, id)).toEqual({
        ok: false,
        motivo: "expirada",
      });
      expect(await estado(id)).toEqual(NADA_MUDOU);
    });

    it("ao conferir o perfil", async () => {
      const id = await desconectado();
      const pendenteId = await t.conectar();
      t.google.cenario.falharProximas("credencial-revogada");
      expect(await reconectar(pendenteId, id)).toEqual({
        ok: false,
        motivo: "acesso-falhou",
      });
      expect(await estado(id)).toEqual(NADA_MUDOU);
    });
  });

  describe("envio duplo reconecta uma vez", () => {
    it("um envio depois do outro", async () => {
      const id = await desconectado();
      const pendenteId = await t.conectar();
      const primeiro = await reconectar(pendenteId, id);
      expect(await reconectar(pendenteId, id)).toEqual(primeiro);
      expect((await estado(id)).situacao).toBe("conectado");
    });

    it("dois envios ao mesmo tempo, em conexões diferentes", async () => {
      const { rows } = await t.client.query("select current_schema() as s");
      const outra = new pg.Client({
        connectionString:
          process.env.DATABASE_URL ??
          "postgresql://mesa10:mesa10_local@127.0.0.1:15432/mesa10",
      });
      await outra.connect();
      try {
        await outra.query(`set search_path to ${rows[0].s}`);
        const id = await desconectado();
        const pendenteId = await t.conectar();
        const [a, b] = await Promise.all([
          reconectar(pendenteId, id),
          reconectar(pendenteId, id, { banco: outra }),
        ]);
        expect(a).toMatchObject({ ok: true, estabelecimentoId: id });
        expect(b).toMatchObject({ ok: true, estabelecimentoId: id });
        expect(await t.contar("estabelecimentos")).toBe(1);
      } finally {
        await outra.end();
      }
    });
  });

  it("queda no meio não deixa a reconexão pela metade", async () => {
    const id = await desconectado();
    const pendenteId = await t.conectar();
    const quebradico = {
      query: (sql: string, valores?: unknown[]) =>
        sql.includes("set situacao = 'conectado'")
          ? Promise.reject(new Error("queda simulada"))
          : t.client.query(sql, valores),
    } as unknown as Banco;
    await expect(
      reconectar(pendenteId, id, { banco: quebradico }),
    ).rejects.toThrow("queda simulada");
    expect(await estado(id)).toEqual(NADA_MUDOU);
    expect(await reconectar(pendenteId, id)).toMatchObject({ ok: true });
  });
});
