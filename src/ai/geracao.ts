// Fila de geração de respostas (03-02, #17). Pega as avaliações pendentes de
// estabelecimentos conectados, das mais antigas para as mais novas, pede a resposta ao
// modelo e guarda a resposta "gerada" (com [nome]), pronta para a publicação (03-03).
// Sem resposta, com demora ou com saída reprovada, a avaliação continua pendente e volta
// depois de uma espera que cresce a cada tentativa, até MAX_TENTATIVAS. Cada chamada passa
// pelo teto de custo do mês (03-04, `teto.ts`).
import type { Banco } from "../reviews/gravacao";
import type { ConfiguracaoDaIA } from "./configuracao";
import { conferirSaida } from "./conferencia";
import { custoDaChamada, estimarCusto } from "./custo";
import { ErroDoModelo, type ModeloDeIA } from "./modelo";
import { montarPedido } from "./pedido";
import { alertarEquipe, registrarIA } from "./registro";
import { acertar, reservar } from "./teto";
import { mesDeSaoPaulo } from "./uso";

export const MAX_TENTATIVAS = 5;
/** Espera depois da 1ª falha; dobra a cada falha (1, 2, 4, 8 minutos...). */
export const ESPERA_BASE_MS = 60_000;
/** O menor tempo que uma geração segura a avaliação. */
export const GERANDO_MS = 2 * 60_000;
/** Folga depois do tempo limite do modelo, para acertar o teto e guardar a resposta. */
export const FOLGA_DA_TRAVA_MS = 60_000;

/**
 * Quanto uma geração segura a avaliação: nunca menos que o tempo limite do modelo mais a
 * folga, senão outra rodada pegaria a mesma avaliação com a chamada ainda no ar.
 */
export function travaDaGeracaoMs(config: ConfiguracaoDaIA): number {
  return Math.max(GERANDO_MS, config.tempoLimiteMs + FOLGA_DA_TRAVA_MS);
}

export function esperaAposFalhas(falhas: number): number {
  return ESPERA_BASE_MS * 2 ** Math.max(0, falhas - 1);
}

type Pendente = {
  id: string;
  texto: string | null;
  estrelas: number;
  tom: string;
  instrucao: string;
};

/** Segura a próxima pendente livre; null quando não há nenhuma. */
async function pegarProxima(
  banco: Banco,
  agora: Date,
  config: ConfiguracaoDaIA,
): Promise<Pendente | null> {
  const { rows } = await banco.query(
    `update avaliacoes a
        set ia_gerando_ate = $1::timestamptz + $2 * interval '1 millisecond'
       from estabelecimentos e join tons_de_voz t on t.id = e.tom_de_voz_id
      where e.id = a.estabelecimento_id
        and a.id = (
          select p.id from avaliacoes p
            join estabelecimentos pe on pe.id = p.estabelecimento_id
           where p.situacao = 'pendente' and pe.situacao = 'conectado'
             and p.ia_tentativas < $3
             and (p.ia_proxima_tentativa is null or p.ia_proxima_tentativa <= $1)
             and (p.ia_gerando_ate is null or p.ia_gerando_ate <= $1)
             and ($4 or nullif(btrim(p.texto), '') is not null)
             and not exists (select 1 from respostas r where r.avaliacao_id = p.id)
           order by p.data, p.id
           limit 1
           for update of p skip locked)
     returning a.id, a.texto, a.estrelas, t.id as tom, t.instrucao`,
    [
      agora,
      travaDaGeracaoMs(config),
      MAX_TENTATIVAS,
      config.soEstrelas === "responder",
    ],
  );
  return rows[0] ?? null;
}

async function falhou(banco: Banco, id: string, agora: Date, motivo: string) {
  const { rows } = await banco.query(
    `update avaliacoes
        set ia_tentativas = ia_tentativas + 1, ia_gerando_ate = null,
            ia_proxima_tentativa =
              $2::timestamptz + $3 * power(2, ia_tentativas) * interval '1 millisecond'
      where id = $1
     returning ia_tentativas as tentativas`,
    [id, agora, ESPERA_BASE_MS],
  );
  const tentativas: number = rows[0]?.tentativas ?? 0;
  registrarIA("geração falhou", { avaliacao: id, motivo, tentativas });
  if (tentativas >= MAX_TENTATIVAS)
    // A avaliação fica sem resposta: a equipe precisa saber (05-03b, #28).
    alertarEquipe("geração desistiu", { avaliacao: id, tentativas });
}

export type ResultadoDaGeracao =
  | { situacao: "vazia" }
  /** O teto do mês foi atingido (03-04): a avaliação continua pendente, sem tentativa. */
  | { situacao: "teto"; avaliacao: string }
  | { situacao: "gerada"; avaliacao: string }
  | { situacao: "duplicada"; avaliacao: string }
  | { situacao: "falhou"; avaliacao: string; motivo: string };

/** Gera a resposta da próxima pendente da fila. */
export async function gerarProxima(
  banco: Banco,
  modelo: ModeloDeIA,
  config: ConfiguracaoDaIA,
  agora: () => Date = () => new Date(),
): Promise<ResultadoDaGeracao> {
  const inicio = agora();
  const p = await pegarProxima(banco, inicio, config);
  if (!p) return { situacao: "vazia" };
  const pedido = montarPedido(
    { texto: p.texto, estrelas: p.estrelas, instrucaoDoTom: p.instrucao },
    config,
  );
  // 03-04: reserva o custo estimado antes de chamar; sem espaço no teto, não chama.
  const mes = mesDeSaoPaulo(inicio);
  const teto = config.tetoMensalUsd;
  const reserva = estimarCusto(pedido, config);
  if (!(await reservar(banco, mes, reserva, teto, inicio))) {
    await banco.query(
      "update avaliacoes set ia_gerando_ate = null where id = $1",
      [p.id],
    );
    return { situacao: "teto", avaliacao: p.id };
  }
  let r: Awaited<ReturnType<ModeloDeIA["gerar"]>>;
  try {
    r = await modelo.gerar(pedido, { tempoLimiteMs: config.tempoLimiteMs });
  } catch (erro) {
    // Na demora, a chamada pode ter sido cobrada: a reserva fica como custo.
    const demora = erro instanceof ErroDoModelo && erro.tipo === "demora";
    const cobrado = { tokensEntrada: 0, tokensSaida: 0, custo: reserva };
    await acertar(banco, mes, reserva, demora ? cobrado : null, teto, agora());
    if (!(erro instanceof ErroDoModelo)) throw erro;
    await falhou(banco, p.id, agora(), erro.tipo);
    return { situacao: "falhou", avaliacao: p.id, motivo: erro.tipo };
  }
  // Fora do try: o acerto acontece uma vez só. Se ele mesmo falhar, o erro sobe e a
  // reserva fica como custo (nunca é devolvida duas vezes).
  const custo = custoDaChamada(r.tokensEntrada, r.tokensSaida, config);
  await acertar(banco, mes, reserva, { ...r, custo }, teto, agora());
  const c = conferirSaida(r.texto);
  if (!c.ok) {
    const motivo = `saida-${c.motivo}`;
    await falhou(banco, p.id, agora(), motivo);
    return { situacao: "falhou", avaliacao: p.id, motivo };
  }
  // A mesma avaliação nunca recebe duas respostas: `respostas.avaliacao_id` é único.
  const { rowCount } = await banco.query(
    `insert into respostas (avaliacao_id, texto, tom_de_voz_id) values ($1, $2, $3)
     on conflict (avaliacao_id) do nothing`,
    [p.id, c.texto, p.tom],
  );
  await banco.query(
    "update avaliacoes set ia_gerando_ate = null where id = $1",
    [p.id],
  );
  return rowCount
    ? { situacao: "gerada", avaliacao: p.id }
    : { situacao: "duplicada", avaliacao: p.id };
}
