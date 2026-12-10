import pg from "pg";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { configuracaoDaIA } from "../../src/ai/configuracao";
import { estimarCusto } from "../../src/ai/custo";
import { gerarProxima } from "../../src/ai/geracao";
import { montarPedido } from "../../src/ai/pedido";
import {
  criarModeloSimulado,
  type ModeloSimulado,
} from "../../src/ai/simulado";
import { usoDoMes } from "../../src/ai/uso";
import { abrirBancoIsolado } from "./banco-isolado";
import { filaDa, lojaComTom, novaAvaliacao } from "./ia-cenario";

let agora = new Date("2026-12-08T12:00:00Z");
const base = configuracaoDaIA({});
/** O custo estimado de cada avaliação destes testes (todas iguais). */
const estimativa = estimarCusto(
  montarPedido(
    {
      texto: "Gostei muito do prato.",
      estrelas: 4,
      instrucaoDoTom: "Seja caloroso.",
    },
    base,
  ),
  base,
);
const comTeto = (vezes: number) => ({
  ...base,
  tetoMensalUsd: Number((estimativa * vezes).toFixed(6)),
});

describe("teto de custo de IA (03-04, T-015)", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let modelo: ModeloSimulado;
  let loja: string;
  let alertas: string[];
  const avaliacoes = async (n: number) => {
    const ids: string[] = [];
    for (let i = 0; i < n; i++)
      ids.push(
        // Datas em ordem: a fila segue a ordem da lista.
        await novaAvaliacao(banco.client, loja, new Date(+agora + i * 1000)),
      );
    return ids;
  };

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
  });
  afterAll(async () => {
    await banco?.fechar();
  });
  beforeEach(async () => {
    agora = new Date("2026-12-08T12:00:00Z");
    await banco.client.query("delete from avaliacoes; delete from uso_ia");
    ({ loja } = await lojaComTom(banco.client));
    modelo = criarModeloSimulado();
    // O custo real de cada chamada é igual à estimativa: o teto fica previsível.
    const original = modelo.gerar.bind(modelo);
    modelo.gerar = async (p, o) => ({
      ...(await original(p, o)),
      tokensEntrada: Math.ceil((p.sistema.length + p.mensagem.length) / 2),
      tokensSaida: p.maxTokens,
    });
    alertas = [];
    vi.spyOn(console, "warn").mockImplementation((l) => void alertas.push(l));
  });
  afterEach(() => vi.restoreAllMocks());

  it("para no teto, avisa uma vez (e aos 80%) e volta na virada do mês", async () => {
    const config = comTeto(2.4);
    const [, , c, d] = await avaliacoes(4);
    const gerar = () => gerarProxima(banco.client, modelo, config, () => agora);
    expect((await gerar()).situacao).toBe("gerada");
    expect(alertas).toEqual([]);
    expect((await gerar()).situacao).toBe("gerada");
    expect(alertas).toHaveLength(1);
    expect(alertas[0]).toMatch(/^\[mesa10:alerta\] uso de IA chegou a 80%/);

    expect(await gerar()).toEqual({ situacao: "teto", avaliacao: c });
    expect(await gerar()).toEqual({ situacao: "teto", avaliacao: c });
    expect(modelo.cenario.pedidos).toHaveLength(2);
    expect(alertas).toHaveLength(2);
    expect(alertas[1]).toMatch(/^\[mesa10:alerta\] teto de IA atingido/);
    const uso = await usoDoMes(banco.client, "2026-12-01");
    expect(uso).toMatchObject({ chamadas: 2, tetoAtingido: true });
    expect(uso.custo).toBeLessThanOrEqual(config.tetoMensalUsd);
    // As outras continuam pendentes, sem contar tentativa.
    for (const id of [c, d])
      expect(await filaDa(banco.client, id)).toMatchObject({
        situacao: "pendente",
        ia_tentativas: 0,
        ia_gerando_ate: null,
      });

    // Ainda em dezembro no horário de Brasília (01/01 às 02:59 em UTC): pausado.
    agora = new Date("2027-01-01T02:59:00Z");
    expect((await gerar()).situacao).toBe("teto");
    // Virada do mês em São Paulo: volta sozinho.
    agora = new Date("2027-01-01T03:00:00Z");
    expect(await gerar()).toEqual({ situacao: "gerada", avaliacao: c });
    expect(await gerar()).toEqual({ situacao: "gerada", avaliacao: d });
    expect((await usoDoMes(banco.client, "2027-01-01")).chamadas).toBe(2);
  });

  it("demora conta a reserva como gasto; falha sem cobrança devolve a reserva", async () => {
    const config = { ...comTeto(10), tempoLimiteMs: 20 };
    await avaliacoes(2);
    const gerar = () => gerarProxima(banco.client, modelo, config, () => agora);
    modelo.cenario.falharProximas("indisponivel");
    expect((await gerar()).situacao).toBe("falhou");
    expect(await usoDoMes(banco.client, "2026-12-01")).toMatchObject({
      custo: 0,
      chamadas: 0,
    });
    modelo.cenario.atrasar(50);
    expect(await gerar()).toMatchObject({ motivo: "demora" });
    const uso = await usoDoMes(banco.client, "2026-12-01");
    expect(uso.chamadas).toBe(1);
    expect(uso.custo).toBeCloseTo(estimativa, 6);
  });

  it("o acerto falha depois de a chamada dar certo: a reserva não é devolvida", async () => {
    const config = comTeto(10);
    await avaliacoes(1);
    let acertos = 0;
    // O aviso de 80% (2º comando do acerto) falha; o 1º já trocou a reserva pelo custo.
    const comFalha = {
      query: (sql: string, valores?: unknown[]) => {
        if (/^\s*update uso_ia\s+set custo/.test(sql)) acertos++;
        if (sql.includes("set aviso_80_em"))
          return Promise.reject(new Error("banco caiu"));
        return banco.client.query(sql, valores);
      },
    } as unknown as typeof banco.client;
    await expect(
      gerarProxima(comFalha, modelo, config, () => agora),
    ).rejects.toThrow("banco caiu");
    expect(acertos).toBe(1);
    const uso = await usoDoMes(banco.client, "2026-12-01");
    expect(uso.chamadas).toBe(1);
    expect(uso.custo).toBeCloseTo(estimativa, 6);
  });

  it("duas gerações ao mesmo tempo não passam do teto", async () => {
    const config = comTeto(1.5);
    await avaliacoes(2);
    const outro = new pg.Client({
      connectionString:
        process.env.DATABASE_URL ??
        "postgresql://mesa10:mesa10_local@127.0.0.1:15432/mesa10",
    });
    await outro.connect();
    try {
      const { rows } = await banco.client.query("show search_path");
      await outro.query(`set search_path to ${rows[0].search_path}`);
      const r = await Promise.all(
        [banco.client, outro].map((c) =>
          gerarProxima(c, modelo, config, () => agora),
        ),
      );
      expect(r.map((x) => x.situacao).sort()).toEqual(["gerada", "teto"]);
      expect(modelo.cenario.pedidos).toHaveLength(1);
      const uso = await usoDoMes(banco.client, "2026-12-01");
      expect(uso.custo).toBeLessThanOrEqual(config.tetoMensalUsd);
    } finally {
      await outro.end();
    }
  });
});
