import { afterEach, describe, expect, it } from "vitest";
import { GET } from "../../app/api/cron/recepcao/route";
import { GET as retencao } from "../../app/api/cron/retencao/route";
import type { Avaliacao } from "../../src/google/cliente";
import { chamadaDoAgendador } from "../../src/reviews/agendador";
import { limiteDeGuarda, situacaoDaNova } from "../../src/reviews/gravacao";
import { desdeDaLeitura, MARGEM_MS } from "../../src/reviews/recepcao";

const AGORA = new Date("2026-12-08T12:00:00Z");
const nova = (respondidaPeloDono: boolean): Avaliacao => ({
  id: "x",
  nomeExibido: "Ana",
  estrelas: 5,
  texto: "Bom",
  data: AGORA,
  respondidaPeloDono,
});

describe("situação de uma avaliação nova", () => {
  it("fica pendente, a menos que o dono já tenha respondido no Google", () => {
    expect(situacaoDaNova(nova(false))).toBe("pendente");
    expect(situacaoDaNova(nova(true))).toBe("respondida");
  });
});

describe("desde quando ler", () => {
  it("sem leitura anterior, os últimos 90 dias", () => {
    expect(desdeDaLeitura(null, AGORA)).toEqual(limiteDeGuarda(AGORA));
    expect(limiteDeGuarda(AGORA)).toEqual(new Date("2026-09-09T12:00:00Z"));
  });

  it("a última leitura menos a margem, nunca antes de 90 dias", () => {
    const ultima = new Date("2026-12-08T11:00:00Z");
    expect(desdeDaLeitura(ultima, AGORA)).toEqual(
      new Date(ultima.getTime() - MARGEM_MS),
    );
    expect(desdeDaLeitura(new Date("2026-01-01T00:00:00Z"), AGORA)).toEqual(
      limiteDeGuarda(AGORA),
    );
  });
});

describe("segredo do agendador", () => {
  const SEGREDO = "segredo-de-teste-com-32-caracteres";

  it("aceita só o Bearer com o segredo certo", () => {
    expect(chamadaDoAgendador(`Bearer ${SEGREDO}`, SEGREDO)).toBe(true);
    expect(chamadaDoAgendador(`Bearer ${SEGREDO}x`, SEGREDO)).toBe(false);
    expect(chamadaDoAgendador(SEGREDO, SEGREDO)).toBe(false);
    expect(chamadaDoAgendador(null, SEGREDO)).toBe(false);
  });

  it("recusa tudo sem segredo configurado ou com segredo curto", () => {
    expect(chamadaDoAgendador("Bearer ", undefined)).toBe(false);
    expect(chamadaDoAgendador("Bearer ", "")).toBe(false);
    expect(chamadaDoAgendador("Bearer curto", "curto")).toBe(false);
  });

  it("aceita o segredo colado com espaço ou quebra de linha no fim", () => {
    expect(
      chamadaDoAgendador(
        `Bearer ${SEGREDO}`,
        ` ${SEGREDO}
`,
      ),
    ).toBe(true);
    expect(chamadaDoAgendador("Bearer ", " ".repeat(20))).toBe(false);
  });

  describe("rota /api/cron/recepcao", () => {
    const anterior = process.env.CRON_SECRET;
    afterEach(() => {
      // Atribuir undefined gravaria a string "undefined" (#48).
      if (anterior === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = anterior;
    });

    it("a rota da retenção também recusa quem não traz o segredo", async () => {
      process.env.CRON_SECRET = SEGREDO;
      const r = await retencao(
        new Request("http://localhost/api/cron/retencao", {
          headers: { authorization: "Bearer outro-segredo-qualquer" },
        }),
      );
      expect(r.status).toBe(401);
    });

    it("recusa quem não traz o segredo, sem tocar no banco", async () => {
      process.env.CRON_SECRET = SEGREDO;
      const sem = await GET(new Request("http://localhost/api/cron/recepcao"));
      expect(sem.status).toBe(401);
      const errado = await GET(
        new Request("http://localhost/api/cron/recepcao", {
          headers: { authorization: "Bearer outro-segredo-qualquer" },
        }),
      );
      expect(errado.status).toBe(401);
      expect(await errado.json()).toEqual({ erro: "não autorizado" });
    });
  });
});
