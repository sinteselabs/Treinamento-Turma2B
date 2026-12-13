import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { configuracaoDaIA } from "../../src/ai/configuracao";
import { gerarProxima } from "../../src/ai/geracao";
import {
  criarModeloSimulado,
  type ModeloSimulado,
} from "../../src/ai/simulado";
import { usoDoMes } from "../../src/ai/uso";
import { abrirBancoIsolado } from "./banco-isolado";
import {
  filaDa,
  lojaComTom,
  novaAvaliacao,
  respostasGuardadas,
} from "./ia-cenario";

const agora = new Date("2026-12-08T12:00:00Z");

describe("geração de respostas com IA (03-02, T-005, T-006, T-009)", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let modelo: ModeloSimulado;
  let loja: string;
  let tom: string;
  const config = configuracaoDaIA({});
  const gerar = (c = config) =>
    gerarProxima(banco.client, modelo, c, () => agora);
  const avaliacao = (extra?: Parameters<typeof novaAvaliacao>[3]) =>
    novaAvaliacao(banco.client, loja, agora, extra);

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
  });
  afterAll(async () => {
    await banco?.fechar();
  });
  beforeEach(async () => {
    await banco.client.query("delete from avaliacoes; delete from uso_ia");
    modelo = criarModeloSimulado();
    ({ loja, tom } = await lojaComTom(banco.client));
  });

  it("gera a resposta com [nome], no tom da loja, sem nome nem e-mail no pedido", async () => {
    const id = await avaliacao({ nome: "Joana Prado joana@exemplo.com" });
    expect(await gerar()).toEqual({ situacao: "gerada", avaliacao: id });
    const [r] = await respostasGuardadas(banco.client);
    expect(r).toMatchObject({
      avaliacao_id: id,
      tom_de_voz_id: tom,
      situacao: "gerada",
    });
    expect(r.texto).toMatch(/^Olá, \[nome\]!/);
    expect(r.texto).not.toContain("Joana");
    const [pedido] = modelo.cenario.pedidos;
    expect(pedido.sistema).toContain("Seja caloroso.");
    expect(pedido.sistema).toContain("português do Brasil");
    expect(pedido.mensagem).toContain("Gostei muito do prato.");
    expect(JSON.stringify(pedido)).not.toMatch(/Joana|Prado|@/);
    expect(pedido.modelo).toBe("claude-haiku-5-5");
    // Continua pendente até a publicação (03-03).
    expect((await filaDa(banco.client, id)).situacao).toBe("pendente");
  });

  it("soma tokens e custo de cada chamada ao uso do mês, inclusive a reprovada", async () => {
    await avaliacao();
    await avaliacao();
    await gerar();
    modelo.cenario.responderCom(() => "");
    await gerar();
    const uso = await usoDoMes(banco.client, "2026-12-01");
    expect(uso.chamadas).toBe(2);
    expect(uso.tokensEntrada).toBeGreaterThan(0);
    expect(uso.tokensSaida).toBeGreaterThan(0);
    expect(uso.custo).toBeGreaterThan(0);
  });

  it("só estrelas segue a configuração (ponto 11); desconectado fica fora", async () => {
    const id = await avaliacao({ texto: null });
    // Padrão confirmado pelo cliente: sem comentário, sem resposta (só espaços também).
    const espacos = await avaliacao({ texto: "   " });
    expect(await gerar(configuracaoDaIA({}))).toEqual({ situacao: "vazia" });
    const responder = configuracaoDaIA({ MESA10_IA_SO_ESTRELAS: "responder" });
    await banco.client.query(
      "update estabelecimentos set situacao = 'desconectado'",
    );
    expect(await gerar(responder)).toEqual({ situacao: "vazia" });
    await banco.client.query(
      "update estabelecimentos set situacao = 'conectado'",
    );
    const gerada = await gerar(responder);
    expect(gerada.situacao).toBe("gerada");
    expect([id, espacos]).toContain(
      (gerada as { avaliacao: string }).avaliacao,
    );
    expect(modelo.cenario.pedidos[0].mensagem).toContain("só as estrelas");
  });

  it("antigas e respondidas não entram na fila", async () => {
    const antiga = await avaliacao();
    const respondida = await avaliacao();
    await banco.client.query(
      "update avaliacoes set situacao = 'antiga' where id = $1",
      [antiga],
    );
    await banco.client.query(
      "update avaliacoes set situacao = 'respondida' where id = $1",
      [respondida],
    );
    expect(await gerar()).toEqual({ situacao: "vazia" });
    expect(modelo.cenario.pedidos).toEqual([]);
  });
});
