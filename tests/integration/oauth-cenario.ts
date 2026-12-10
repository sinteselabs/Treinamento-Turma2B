// Preparação comum dos testes do registro pelo OAuth (02-02): um esquema isolado com
// tom padrão, um Google simulado novo e um dono novo a cada teste.
import { randomBytes, randomUUID } from "node:crypto";
import type pg from "pg";
import { afterAll, beforeAll, beforeEach, expect } from "vitest";
import {
  concluirConexao,
  iniciarConexao,
  perfisDaConexao,
  type Banco,
} from "../../src/establishments/conexao";
import { registrarEstabelecimento } from "../../src/establishments/registro";
import {
  criarGoogleSimulado,
  LOCAL_SIMULADO,
  type ClienteGoogleSimulado,
} from "../../src/google/simulado";
import { abrirBancoIsolado } from "./banco-isolado";

export const RETORNO = "http://localhost:3000/google/retorno";
export const SEGUNDO_LOCAL = "accounts/simulada/locations/2";

type Retorno = { state?: string | null; codigo?: string | null; erro?: string };
type Iniciada = { pendenteId: string; state: string | null };

export function prepararOAuth() {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  // Preenchidos nos ganchos abaixo, antes de cada teste.
  const t = {
    client: undefined as unknown as pg.Client,
    google: undefined as unknown as ClienteGoogleSimulado,
    dono: "",
  };
  const acoes = {
    async contar(tabela: string): Promise<number> {
      const { rows } = await t.client.query(`select count(*) from ${tabela}`);
      return Number(rows[0].count);
    },

    async novoUsuario(): Promise<string> {
      const id = randomUUID();
      await t.client.query(
        "insert into usuarios (id, nome, email) values ($1, 'Dono', $2)",
        [id, `${id}@example.com`],
      );
      return id;
    },

    /** Clica em "Conectar com o Google" e lê o state do endereço do consentimento. */
    async iniciar(usuarioId: string = t.dono): Promise<Iniciada> {
      const { pendenteId, endereco } = await iniciarConexao(
        t.client,
        t.google,
        { usuarioId, redirectUri: RETORNO },
      );
      const state = new URL(endereco, RETORNO).searchParams.get("state");
      return { pendenteId, state };
    },

    /** O retorno do Google, com o que vier no endereço. */
    retorno(
      usuarioId: string,
      pendenteId: string | undefined,
      q: Retorno,
    ): ReturnType<typeof concluirConexao> {
      return concluirConexao(t.client, t.google, {
        usuarioId,
        pendenteId,
        state: q.state ?? null,
        codigo: q.codigo ?? null,
        erro: q.erro ?? null,
        redirectUri: RETORNO,
      });
    },

    /** Conexão autorizada, pronta para escolher o perfil. */
    async conectar(usuarioId: string = t.dono): Promise<string> {
      const { pendenteId, state }: Iniciada = await acoes.iniciar(usuarioId);
      const r: unknown = await acoes.retorno(usuarioId, pendenteId, {
        state,
        codigo: "simulado-codigo",
      });
      expect(r).toEqual({ ok: true });
      return pendenteId;
    },

    perfis(
      pendenteId: string,
      usuarioId: string = t.dono,
    ): ReturnType<typeof perfisDaConexao> {
      return perfisDaConexao(t.client, t.google, { usuarioId, pendenteId });
    },

    registrar(
      pendenteId: string,
      usuarioId: string = t.dono,
      perfil: string = LOCAL_SIMULADO,
      conexao: Banco = t.client,
    ): ReturnType<typeof registrarEstabelecimento> {
      return registrarEstabelecimento(conexao, t.google, {
        usuarioId,
        pendenteId,
        perfil,
      });
    },
  };

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    t.client = banco.client;
    // Chave gerada para o teste: nunca é gravada.
    process.env.MESA10_CHAVE_CREDENCIAL = randomBytes(32).toString("base64");
    // O tom padrão vem da migração 0006 (03-01).
    await t.client.query(
      "insert into tons_de_voz (nome, instrucao) values ('Outro', 'i')",
    );
  });

  beforeEach(async () => {
    await t.client.query("delete from estabelecimentos");
    await t.client.query("delete from conexoes_google_pendentes");
    t.google = criarGoogleSimulado();
    t.dono = await acoes.novoUsuario();
  });

  afterAll(async () => {
    await banco?.fechar();
  });

  return Object.assign(t, acoes);
}
