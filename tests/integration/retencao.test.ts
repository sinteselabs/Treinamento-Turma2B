import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { limiteDeGuarda } from "../../src/reviews/gravacao";
import { aplicarRetencao } from "../../src/reviews/retencao";
import { abrirBancoIsolado } from "./banco-isolado";
import { criarCenario } from "./cenario";

const AGORA = new Date("2026-12-11T12:00:00Z");
const UM_DIA = 86_400_000;
const atras = (ms: number) => new Date(AGORA.getTime() - ms);

describe("retenção de 90 dias (05-02, T-013)", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
  });
  afterAll(async () => {
    await banco?.fechar();
  });

  it("apaga avaliações com mais de 90 dias e suas respostas; 89 e 90 dias ficam", async () => {
    const { loja, tom, dono } = await criarCenario(banco.client);
    const datas = {
      "89-dias": atras(89 * UM_DIA),
      "90-dias": atras(90 * UM_DIA),
      "90-dias-e-1-min": atras(90 * UM_DIA + 60_000),
      "91-dias": atras(91 * UM_DIA),
    };
    for (const [id, data] of Object.entries(datas)) {
      await banco.client.query(
        `with a as (insert into avaliacoes (estabelecimento_id, id_google, estrelas, data, situacao)
                    values ($1, $2, 5, $3, 'respondida') returning id)
         insert into respostas (avaliacao_id, texto, tom_de_voz_id, situacao)
         select id, 'Obrigado!', $4, 'publicada' from a`,
        [loja, id, data, tom],
      );
    }
    await banco.client.query(
      `insert into conexoes_google_pendentes (usuario_id, state_hash, criada_em, expira_em)
       values ($1, repeat('a', 64), $2, $3), ($1, repeat('b', 64), $4, $5)`,
      [
        dono,
        atras(60 * 60_000),
        atras(50 * 60_000),
        atras(60_000),
        new Date(AGORA.getTime() + 9 * 60_000),
      ],
    );

    expect(await aplicarRetencao(banco.client, AGORA)).toEqual({
      avaliacoes: 2,
      respostas: 2,
      conexoesVencidas: 1,
    });

    const { rows } = await banco.client.query(
      `select a.id_google, r.id is not null as com_resposta
         from avaliacoes a left join respostas r on r.avaliacao_id = a.id
        where a.estabelecimento_id = $1 order by a.id_google`,
      [loja],
    );
    expect(rows).toEqual([
      { id_google: "89-dias", com_resposta: true },
      { id_google: "90-dias", com_resposta: true },
    ]);
    // Depois da rotina, nenhuma avaliação com mais de 90 dias fica no banco.
    const { rows: velhas } = await banco.client.query(
      "select count(*)::int as n from avaliacoes where data < $1",
      [limiteDeGuarda(AGORA)],
    );
    expect(velhas[0].n).toBe(0);
    const { rows: conexoes } = await banco.client.query(
      "select state_hash from conexoes_google_pendentes where usuario_id = $1",
      [dono],
    );
    expect(conexoes).toEqual([{ state_hash: "b".repeat(64) }]);

    // Rodar de novo não apaga mais nada.
    expect(await aplicarRetencao(banco.client, AGORA)).toEqual({
      avaliacoes: 0,
      respostas: 0,
      conexoesVencidas: 0,
    });
  });
});
