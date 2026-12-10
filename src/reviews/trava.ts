// Trava com vencimento por estabelecimento, gravada no banco (02-04, #47): impede que duas
// leituras do Google (rodadas da recepção ou a importação depois do registro) corram ao
// mesmo tempo. Um único comando, que vale em qualquer conexão, inclusive no pooler do
// Supabase em modo transação. Solta, `lendo_ate` guarda a hora da última tentativa: a
// rodada começa por quem espera há mais tempo.
import type { Banco } from "./gravacao";

/**
 * Por quanto tempo uma leitura segura o estabelecimento. Passa com folga do limite da rota
 * (60 s) e vence antes da próxima rodada (15 min): uma leitura interrompida não o prende.
 */
export const TRAVA_MS = 5 * 60 * 1000;

/** Pega a trava; devolve o vencimento como texto (o `Date` perde os microssegundos). */
export async function travar(banco: Banco, id: string): Promise<string | null> {
  const { rows } = await banco.query(
    `update estabelecimentos
        set lendo_ate = clock_timestamp() + $2 * interval '1 millisecond'
      where id = $1 and (lendo_ate is null or lendo_ate <= clock_timestamp())
     returning lendo_ate::text as vence`,
    [id, TRAVA_MS],
  );
  return rows[0]?.vence ?? null;
}

/** Solta só a própria trava: se ela venceu e outra leitura pegou, não mexe. */
export async function destravar(banco: Banco, id: string, vence: string) {
  await banco.query(
    `update estabelecimentos set lendo_ate = clock_timestamp()
      where id = $1 and lendo_ate = $2::timestamptz`,
    [id, vence],
  );
}
