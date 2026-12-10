// Teto de custo de IA (03-04, #19). Antes de cada chamada, o custo estimado é reservado no
// registro do mês num único comando, que só passa se couber no teto: duas gerações ao
// mesmo tempo nunca passam dele. Depois, a reserva é acertada com o custo real. Ao atingir
// o teto, o mês fica pausado e a equipe é avisada uma vez; na virada, volta sozinho.
import type { Banco } from "../reviews/gravacao";
import { alertarEquipe } from "./registro";
import type { Uso } from "./uso";

/** Fração do teto em que a equipe recebe o primeiro aviso. */
export const AVISO_PARCIAL = 0.8;

/** A decisão, sem banco: gerar só se o mês não está pausado e a estimativa cabe. */
export function decidirGeracao(
  uso: { custo: number; tetoAtingido: boolean },
  teto: number,
  estimativa: number,
): "gerar" | "pausar" {
  if (uso.tetoAtingido) return "pausar";
  return uso.custo + estimativa <= teto ? "gerar" : "pausar";
}

/** Reserva a estimativa no mês; false quando não cabe (e o mês fica pausado). */
export async function reservar(
  banco: Banco,
  mes: string,
  estimativa: number,
  teto: number,
  agora: Date,
): Promise<boolean> {
  // A linha do mês fica travada durante o comando: a soma e a conferência são atômicas.
  const { rows } = await banco.query(
    `insert into uso_ia as u (mes, custo)
     select $1, $2::numeric where $2::numeric <= $3::numeric
     on conflict (mes) do update set custo = u.custo + excluded.custo
      where u.aviso_teto_em is null and u.custo + excluded.custo <= $3::numeric
     returning custo`,
    [mes, estimativa, teto],
  );
  if (rows[0]) return true;
  await tetoAtingido(banco, mes, teto, agora);
  return false;
}

/** Marca o mês como pausado; avisa a equipe só na primeira vez. */
async function tetoAtingido(
  banco: Banco,
  mes: string,
  teto: number,
  agora: Date,
) {
  const { rows } = await banco.query(
    `insert into uso_ia as u (mes, aviso_teto_em) values ($1, $2)
     on conflict (mes) do update set aviso_teto_em = excluded.aviso_teto_em
      where u.aviso_teto_em is null
     returning custo::float8 as custo`,
    [mes, agora],
  );
  if (rows[0])
    alertarEquipe(
      "teto de IA atingido: respostas pausadas até a virada do mês",
      {
        mes,
        custo: rows[0].custo,
        teto,
      },
    );
}

/**
 * Troca a reserva pelo custo real e soma os tokens. `real` null: a chamada não foi feita
 * ou foi recusada sem cobrança, e a reserva é devolvida.
 */
export async function acertar(
  banco: Banco,
  mes: string,
  reservado: number,
  real: Uso | null,
  teto: number,
  agora: Date,
): Promise<void> {
  await banco.query(
    `update uso_ia
        set custo = greatest(0, custo - $2::numeric + $3::numeric),
            tokens_entrada = tokens_entrada + $4,
            tokens_saida = tokens_saida + $5,
            chamadas = chamadas + $6
      where mes = $1`,
    [
      mes,
      reservado,
      real?.custo ?? 0,
      real?.tokensEntrada ?? 0,
      real?.tokensSaida ?? 0,
      real ? 1 : 0,
    ],
  );
  if (!real) return;
  const { rows } = await banco.query(
    `update uso_ia set aviso_80_em = $3
      where mes = $1 and aviso_80_em is null and custo >= $2::numeric
     returning custo::float8 as custo`,
    [mes, teto * AVISO_PARCIAL, agora],
  );
  if (rows[0])
    alertarEquipe("uso de IA chegou a 80% do teto do mês", {
      mes,
      custo: rows[0].custo,
      teto,
    });
}
