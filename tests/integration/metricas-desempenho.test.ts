// O cálculo de 90 dias cabe na tela em 3 segundos (04-01, NFR-04). A carga é bem maior que
// a esperada: 20.000 avaliações numa loja só, contra 50 a 100 por semana.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calcularMetricas } from "../../src/metrics/metricas";
import { periodoFixo } from "../../src/metrics/periodo";
import { abrirBancoIsolado } from "./banco-isolado";
import { criarCenario, type Cenario } from "./cenario";

const AGORA = new Date("2026-12-11T15:00:00Z");

describe("desempenho das métricas de 90 dias", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let a: Cenario;

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
    a = await criarCenario(banco.client);
    await banco.client.query(
      `insert into avaliacoes (estabelecimento_id, id_google, estrelas, data)
       select $1, 'g-' || i, 1 + i % 5, $2::timestamptz - (i % 89) * interval '1 day'
         from generate_series(1, 20000) as i`,
      [a.loja, AGORA],
    );
    await banco.client.query("analyze avaliacoes");
  });

  afterAll(async () => {
    await banco?.fechar();
  });

  it("calcula em menos de meio segundo", async () => {
    const periodo = periodoFixo("total", AGORA);
    const antes = performance.now();
    const m = await calcularMetricas(banco.client, a.dono, a.loja, periodo);
    expect(performance.now() - antes).toBeLessThan(500);
    expect(m.total).toBe(20000);
  });

  it("tem o índice das métricas no lugar do antigo", async () => {
    const { rows } = await banco.client.query(
      `select indexname from pg_indexes
        where schemaname = current_schema() and tablename = 'avaliacoes'`,
    );
    const indices = rows.map((r) => r.indexname);
    expect(indices).toContain("avaliacoes_para_metricas");
    expect(indices).not.toContain("avaliacoes_por_data");
  });
});
