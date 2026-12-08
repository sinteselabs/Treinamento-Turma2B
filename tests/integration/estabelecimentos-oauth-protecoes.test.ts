import pg from "pg";
import { describe, expect, it } from "vitest";
import type { Banco } from "../../src/establishments/conexao";
import { LOCAL_SIMULADO } from "../../src/google/simulado";
import { prepararOAuth } from "./oauth-cenario";

const CODIGO = "simulado-codigo";

describe("registro pelo OAuth: envio duplo, queda, state e validade", () => {
  const t = prepararOAuth();

  describe("enviar duas vezes cria um só estabelecimento", () => {
    it("um envio depois do outro", async () => {
      const pendenteId = await t.conectar();
      const primeiro = await t.registrar(pendenteId);
      const segundo = await t.registrar(pendenteId);
      expect(segundo).toEqual({ ...primeiro, novo: false });
      expect(await t.contar("estabelecimentos")).toBe(1);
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
        const pendenteId = await t.conectar();
        const [a, b] = await Promise.all([
          t.registrar(pendenteId),
          t.registrar(pendenteId, t.dono, LOCAL_SIMULADO, outra),
        ]);
        expect(a).toMatchObject({ ok: true });
        expect(b).toMatchObject({ ok: true });
        expect([a, b].filter((r) => r.ok && r.novo)).toHaveLength(1);
        expect(await t.contar("estabelecimentos")).toBe(1);
        expect(await t.contar("acessos")).toBe(1);
      } finally {
        await outra.end();
      }
    });
  });

  it("queda no meio não deixa registro pela metade", async () => {
    const pendenteId = await t.conectar();
    const quebradico = {
      query: (sql: string, valores?: unknown[]) =>
        sql.includes("insert into acessos")
          ? Promise.reject(new Error("queda simulada"))
          : t.client.query(sql, valores),
    } as unknown as Banco;
    await expect(
      t.registrar(pendenteId, t.dono, LOCAL_SIMULADO, quebradico),
    ).rejects.toThrow("queda simulada");
    expect(await t.contar("estabelecimentos")).toBe(0);
    expect(await t.contar("credenciais_google")).toBe(0);
    // A conexão segue valendo: tentar de novo registra.
    expect(await t.registrar(pendenteId)).toMatchObject({
      ok: true,
      novo: true,
    });
  });

  describe("o state do OAuth é verificado", () => {
    const recusado = { ok: false, motivo: "state-invalido" };

    it("retorno sem state é recusado", async () => {
      const { pendenteId } = await t.iniciar();
      expect(await t.retorno(t.dono, pendenteId, { codigo: CODIGO })).toEqual(
        recusado,
      );
    });

    it("retorno com o state de outra conexão é recusado", async () => {
      const { pendenteId } = await t.iniciar();
      const { state } = await t.iniciar();
      expect(
        await t.retorno(t.dono, pendenteId, { state, codigo: CODIGO }),
      ).toEqual(recusado);
    });

    it("a conexão de outro usuário, ou sem cookie, é recusada", async () => {
      const { pendenteId, state } = await t.iniciar();
      const intruso = await t.novoUsuario();
      for (const [usuario, id] of [
        [intruso, pendenteId],
        [t.dono, undefined],
        [t.dono, "nao-e-um-id"],
      ] as const)
        expect(await t.retorno(usuario, id, { state, codigo: CODIGO })).toEqual(
          recusado,
        );
      expect(await t.registrar(pendenteId, intruso)).toMatchObject({
        ok: false,
      });
    });

    it("o mesmo retorno não é aceito duas vezes", async () => {
      const { pendenteId, state } = await t.iniciar();
      const q = { state, codigo: CODIGO };
      expect(await t.retorno(t.dono, pendenteId, q)).toEqual({ ok: true });
      expect(await t.retorno(t.dono, pendenteId, q)).toEqual(recusado);
    });
  });

  describe("conexão pendente vencida", () => {
    const vencer = () =>
      t.client.query(
        `update conexoes_google_pendentes
            set criada_em = now() - interval '11 minutes',
                expira_em = now() - interval '1 minute'`,
      );

    it("é recusada no retorno do Google", async () => {
      const { pendenteId, state } = await t.iniciar();
      await vencer();
      expect(
        await t.retorno(t.dono, pendenteId, { state, codigo: CODIGO }),
      ).toEqual({ ok: false, motivo: "expirada" });
    });

    it("é recusada ao registrar e não lista perfis", async () => {
      const pendenteId = await t.conectar();
      await vencer();
      expect(await t.perfis(pendenteId)).toEqual({ situacao: "sem-conexao" });
      expect(await t.registrar(pendenteId)).toEqual({
        ok: false,
        motivo: "expirada",
      });
      expect(await t.contar("estabelecimentos")).toBe(0);
    });

    it("é apagada quando uma nova conexão começa", async () => {
      await t.iniciar();
      await vencer();
      await t.iniciar();
      expect(await t.contar("conexoes_google_pendentes")).toBe(1);
    });

    it("vale por 10 minutos", async () => {
      await t.iniciar();
      const { rows } = await t.client.query(
        "select extract(epoch from expira_em - criada_em) as s from conexoes_google_pendentes",
      );
      expect(Number(rows[0].s)).toBe(600);
    });
  });
});
