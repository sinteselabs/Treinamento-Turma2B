import { describe, expect, it } from "vitest";
import { lerCredencial } from "../../src/data/credenciais";
import {
  LOCAL_SIMULADO,
  TITULO_SIMULADO,
  TOKEN_DE_RENOVACAO_SIMULADO,
  USUARIO_GOOGLE_SIMULADO,
} from "../../src/google/simulado";
import { concluirConexao } from "../../src/establishments/conexao";
import { prepararOAuth, RETORNO, SEGUNDO_LOCAL } from "./oauth-cenario";

describe("registro do estabelecimento pelo OAuth (Google simulado)", () => {
  const t = prepararOAuth();

  it("fluxo completo: autoriza, lista os perfis e registra com root, credencial e tom padrão", async () => {
    const pendenteId = await t.conectar();
    expect(await t.perfis(pendenteId)).toEqual({
      situacao: "perfis",
      perfis: [{ id: LOCAL_SIMULADO, titulo: TITULO_SIMULADO }],
    });

    const r = await t.registrar(pendenteId);
    expect(r).toMatchObject({ ok: true, novo: true });
    const id = (r as { estabelecimentoId: string }).estabelecimentoId;

    const { rows } = await t.client.query(
      `select e.nome, e.situacao, t.padrao, a.usuario_id, a.papel
         from estabelecimentos e join tons_de_voz t on t.id = e.tom_de_voz_id
         join acessos a on a.estabelecimento_id = e.id where e.id = $1`,
      [id],
    );
    expect(rows).toEqual([
      {
        nome: TITULO_SIMULADO,
        situacao: "conectado",
        padrao: true,
        usuario_id: t.dono,
        papel: "root",
      },
    ]);
    expect(await lerCredencial(t.client, id)).toBe(TOKEN_DE_RENOVACAO_SIMULADO);
    // D-019: guarda o usuário Google que autorizou.
    const { rows: usuario } = await t.client.query(
      "select usuario_google from estabelecimentos where id = $1",
      [id],
    );
    expect(usuario[0].usuario_google).toBe(USUARIO_GOOGLE_SIMULADO);

    // A conexão foi usada uma vez e não guarda mais tokens.
    const pendente = await t.client.query(
      "select usada_em, tokens_cifrados from conexoes_google_pendentes",
    );
    expect(pendente.rows[0].usada_em).not.toBeNull();
    expect(pendente.rows[0].tokens_cifrados).toBeNull();
  });

  it("a credencial não aparece em claro no banco nem no resultado", async () => {
    const { pendenteId, state } = await t.iniciar();
    const r1 = await t.retorno(t.dono, pendenteId, {
      state,
      codigo: "simulado-codigo",
    });
    const { rows } = await t.client.query(
      "select * from conexoes_google_pendentes",
    );
    const r2 = await t.registrar(pendenteId);
    const credenciais = await t.client.query(
      "select * from credenciais_google",
    );
    const tudo = JSON.stringify([r1, rows, r2, credenciais.rows]);
    expect(tudo).not.toMatch(/simulado-acesso|simulado-renovacao/);
    expect(tudo).not.toContain(state!);
    expect(rows[0].tokens_cifrados).toMatch(/^v1\./);
  });

  it("o mesmo dono registra mais de um estabelecimento (FR-02)", async () => {
    t.google.cenario.adicionarAvaliacao({ reviewId: "x" }, SEGUNDO_LOCAL);
    expect(await t.registrar(await t.conectar())).toMatchObject({ ok: true });
    expect(
      await t.registrar(await t.conectar(), t.dono, SEGUNDO_LOCAL),
    ).toMatchObject({ ok: true, novo: true });
    const { rows } = await t.client.query(
      "select count(*) from acessos where usuario_id = $1 and papel = 'root'",
      [t.dono],
    );
    expect(Number(rows[0].count)).toBe(2);
  });

  describe("sem autorização válida nada é registrado (FR-03)", () => {
    it("o Google recusa a troca do código", async () => {
      const { pendenteId, state } = await t.iniciar();
      t.google.cenario.falharProximas("credencial-revogada");
      expect(
        await t.retorno(t.dono, pendenteId, {
          state,
          codigo: "simulado-codigo",
        }),
      ).toEqual({ ok: false, motivo: "acesso-falhou" });
      expect(await t.registrar(pendenteId)).toEqual({
        ok: false,
        motivo: "expirada",
      });
      expect(await t.contar("estabelecimentos")).toBe(0);
    });

    it("código inválido", async () => {
      const { pendenteId, state } = await t.iniciar();
      expect(
        await t.retorno(t.dono, pendenteId, { state, codigo: "outro" }),
      ).toEqual({ ok: false, motivo: "acesso-falhou" });
    });

    it("o dono nega o acesso no Google", async () => {
      const { pendenteId, state } = await t.iniciar();
      expect(
        await t.retorno(t.dono, pendenteId, { state, erro: "access_denied" }),
      ).toEqual({ ok: false, motivo: "acesso-falhou" });
      expect(await t.contar("estabelecimentos")).toBe(0);
    });

    it("a credencial é revogada antes de listar ou de registrar", async () => {
      const pendenteId = await t.conectar();
      t.google.cenario.revogar();
      expect(await t.perfis(pendenteId)).toEqual({
        situacao: "acesso-falhou",
      });

      t.google.cenario.reiniciar();
      const outra = await t.conectar();
      t.google.cenario.falharProximas("credencial-revogada");
      expect(await t.registrar(outra)).toEqual({
        ok: false,
        motivo: "acesso-falhou",
      });
      expect(await t.contar("estabelecimentos")).toBe(0);
      expect(await t.contar("credenciais_google")).toBe(0);
    });
  });

  it("conta sem perfil: explica e não registra nada", async () => {
    t.google.cenario.removerLocais();
    const pendenteId = await t.conectar();
    expect(await t.perfis(pendenteId)).toEqual({ situacao: "sem-perfil" });
    expect(await t.registrar(pendenteId)).toMatchObject({ ok: false });
    expect(await t.contar("estabelecimentos")).toBe(0);
  });

  it("perfil fora da conta conectada é recusado", async () => {
    expect(
      await t.registrar(
        await t.conectar(),
        t.dono,
        "accounts/outra/locations/9",
      ),
    ).toEqual({ ok: false, motivo: "perfil-desconhecido" });
  });

  it("perfil já registrado por outra conta: recusa e mantém a conexão para escolher outro", async () => {
    expect(await t.registrar(await t.conectar())).toMatchObject({ ok: true });
    const outro = await t.novoUsuario();
    t.google.cenario.adicionarAvaliacao({ reviewId: "x" }, SEGUNDO_LOCAL);
    const pendenteId = await t.conectar(outro);
    expect(await t.registrar(pendenteId, outro)).toEqual({
      ok: false,
      motivo: "perfil-de-outra-conta",
    });
    expect(await t.contar("estabelecimentos")).toBe(1);
    expect(await t.registrar(pendenteId, outro, SEGUNDO_LOCAL)).toMatchObject({
      ok: true,
    });
  });

  it("Google sem token de renovação: o acesso falhou e nada é registrado", async () => {
    const { pendenteId, state } = await t.iniciar();
    const semRenovacao = {
      ...t.google,
      trocarCodigo: async (p: { codigo: string; redirectUri: string }) => ({
        ...(await t.google.trocarCodigo(p)),
        renovacao: "",
      }),
    };
    expect(
      await concluirConexao(t.client, semRenovacao, {
        usuarioId: t.dono,
        pendenteId,
        state,
        codigo: "simulado-codigo",
        erro: null,
        redirectUri: RETORNO,
      }),
    ).toEqual({ ok: true });
    expect(await t.registrar(pendenteId)).toEqual({
      ok: false,
      motivo: "acesso-falhou",
    });
    expect(await t.contar("estabelecimentos")).toBe(0);
    expect(await t.contar("credenciais_google")).toBe(0);
  });
});
