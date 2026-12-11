import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AcessoNegado } from "../../src/access/exigirAcesso";
import { criarProvedorSimulado } from "../../src/auth/provedor-simulado";
import {
  aceitarConvite,
  situacaoDoConvite,
  buscarConvite,
} from "../../src/invites/aceite";
import { enviarConvite, listarConvites } from "../../src/invites/convites";
import { abrirBancoIsolado } from "./banco-isolado";
import { criarCenario, type Cenario } from "./cenario";

const DIA = 24 * 60 * 60 * 1000;
const ORIGEM = "http://localhost:3000";

describe("convites (05-01)", () => {
  let banco: Awaited<ReturnType<typeof abrirBancoIsolado>>;
  let c: Cenario;
  let provedor: ReturnType<typeof criarProvedorSimulado>;
  let email: string;

  beforeAll(async () => {
    banco = await abrirBancoIsolado();
  });
  afterAll(async () => {
    await banco?.fechar();
  });
  beforeEach(async () => {
    c = await criarCenario(banco.client);
    provedor = criarProvedorSimulado();
    email = `novo-${randomUUID()}@exemplo.com`;
  });

  const enviar = (usuarioId: string, para = email, agora?: Date) =>
    enviarConvite(banco.client, provedor, {
      usuarioId,
      estabelecimentoId: c.loja,
      email: para,
      origem: ORIGEM,
      agora,
    });
  const lista = (agora?: Date) =>
    listarConvites(banco.client, c.dono, c.loja, agora);
  const codigoEnviado = () =>
    new URL(provedor.caixaDeEntrada()[0].link).searchParams.get("codigo")!;
  const sessao = (de = email) => ({
    id: randomUUID(),
    email: de,
    nome: "Pessoa Convidada",
  });
  const papel = async (usuario: string) =>
    (
      await banco.client.query(
        "select papel from acessos where usuario_id = $1 and estabelecimento_id = $2",
        [usuario, c.loja],
      )
    ).rows[0]?.papel;

  it("o root envia e vê o convite pendente; o link leva ao aceite", async () => {
    expect(await enviar(c.dono, ` ${email.toUpperCase()} `)).toEqual({
      ok: true,
      email,
    });
    expect(await lista()).toMatchObject([{ email, situacao: "pendente" }]);
    const [mensagem] = provedor.caixaDeEntrada();
    expect(mensagem.para).toBe(email);
    expect(new URL(mensagem.link).pathname).toBe("/convites/aceitar");
  });

  it("aceitar cria a conta, dá o acesso de convidado e vale uma vez só", async () => {
    await enviar(c.dono);
    const codigo = codigoEnviado();
    const pessoa = sessao();
    expect(await aceitarConvite(banco.client, pessoa, codigo)).toEqual({
      ok: true,
      estabelecimentoId: c.loja,
    });
    expect(await papel(pessoa.id)).toBe("convidado");
    expect(await lista()).toMatchObject([{ situacao: "aceito" }]);
    expect(await aceitarConvite(banco.client, pessoa, codigo)).toEqual({
      ok: false,
    });
    expect(await situacaoDoConvite(banco.client, pessoa, codigo)).toMatchObject(
      { passo: "usado" },
    );
  });

  it("outro e-mail não aceita e o convite continua pendente", async () => {
    await enviar(c.dono);
    const outra = sessao(`outra-${randomUUID()}@exemplo.com`);
    expect(await aceitarConvite(banco.client, outra, codigoEnviado())).toEqual({
      ok: false,
    });
    expect(await papel(outra.id)).toBeUndefined();
    expect(await lista()).toMatchObject([{ situacao: "pendente" }]);
  });

  it("convite vencido vira expirado e não é aceito", async () => {
    const antes = new Date(Date.now() - 7 * DIA);
    await enviar(c.dono, email, antes);
    const pessoa = sessao();
    const codigo = codigoEnviado();
    expect(await situacaoDoConvite(banco.client, pessoa, codigo)).toMatchObject(
      { passo: "expirado" },
    );
    expect(await aceitarConvite(banco.client, pessoa, codigo)).toEqual({
      ok: false,
    });
    expect(await lista()).toMatchObject([{ situacao: "expirado" }]);
    // Um novo envio depois do prazo cria outro convite, com outro código.
    await enviar(c.dono);
    expect(codigoEnviado()).not.toBe(codigo);
    expect((await lista()).map((i) => i.situacao)).toEqual([
      "pendente",
      "expirado",
    ]);
  });

  it("abrir o link não expira os outros convites vencidos", async () => {
    await enviar(c.dono, email, new Date(Date.now() - 7 * DIA));
    expect(await buscarConvite(banco.client, randomUUID())).toBeNull();
    const { rows } = await banco.client.query(
      "select situacao from convites where lower(email) = lower($1)",
      [email],
    );
    expect(rows).toEqual([{ situacao: "pendente" }]);
  });

  it("reenviar um pendente renova o prazo sem criar outro convite", async () => {
    const antes = new Date(Date.now() - 6 * DIA);
    await enviar(c.dono, email, antes);
    const codigo = codigoEnviado();
    await enviar(c.dono, email.toUpperCase());
    expect(codigoEnviado()).toBe(codigo);
    const [convite, ...resto] = await lista();
    expect(resto).toEqual([]);
    expect(convite.enviadoEm.getTime()).toBeGreaterThan(antes.getTime());
  });

  it("recusa o próprio e-mail, quem já tem acesso e e-mail incompleto", async () => {
    for (const [para, motivo] of [
      [`${c.dono}@example.com`, "seu próprio e-mail"],
      [`${c.convidado}@EXAMPLE.com`, "já tem acesso"],
      ["sem-arroba", "e-mail completo"],
    ]) {
      expect(await enviar(c.dono, para)).toMatchObject({
        ok: false,
        erro: expect.stringContaining(motivo),
      });
    }
    expect(await lista()).toEqual([]);
    expect(provedor.caixaDeEntrada()).toEqual([]);
  });

  it("convidado e estranho não enviam nem veem os convites", async () => {
    for (const usuario of [c.convidado, c.estranho]) {
      await expect(enviar(usuario)).rejects.toBeInstanceOf(AcessoNegado);
      await expect(
        listarConvites(banco.client, usuario, c.loja),
      ).rejects.toBeInstanceOf(AcessoNegado);
    }
    expect(provedor.caixaDeEntrada()).toEqual([]);
  });
});
