// Configuração da IA (03-02, 03-04, D-004), lida só de variáveis de ambiente. A chave da
// API nunca tem padrão nem vai para log. Os valores que dependem do cliente têm um padrão
// PROVISÓRIO, documentado em `.env.example`: o teto mensal (ponto 2) e o que fazer com
// avaliações só com estrelas (ponto 11).

export const MODELO_PADRAO = "claude-haiku-5-5";

/** Avaliação sem texto: gerar a resposta só pelas estrelas ou deixar sem resposta. */
export type SoEstrelas = "responder" | "ignorar";

export type ConfiguracaoDaIA = {
  modelo: string;
  /** Teto do mês em dólares (o fornecedor cobra em dólar). */
  tetoMensalUsd: number;
  /** Preço por milhão de tokens, em dólares. */
  precoEntradaUsd: number;
  precoSaidaUsd: number;
  soEstrelas: SoEstrelas;
  /** Quanto esperar o modelo em cada chamada. */
  tempoLimiteMs: number;
  /** Teto de tokens da resposta; entra também na estimativa reservada antes da chamada. */
  maxTokens: number;
};

type Ambiente = Record<string, string | undefined>;

/** Provisório, a confirmar com o cliente (ponto 2). */
export const TETO_MENSAL_PROVISORIO_USD = 50;
/** Preços de Haiku 5.5 em docs/research.md (US$ 0,10 e US$ 0,50 por milhão). */
export const PRECO_ENTRADA_PADRAO_USD = 0.1;
export const PRECO_SAIDA_PADRAO_USD = 0.5;
/** Provisório, a confirmar com o cliente (ponto 11). */
export const SO_ESTRELAS_PROVISORIO: SoEstrelas = "responder";

function numero(valor: string | undefined, padrao: number, nome: string) {
  if (valor === undefined || valor.trim() === "") return padrao;
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0)
    throw new Error(`${nome} deve ser um número maior ou igual a zero.`);
  return n;
}

export function configuracaoDaIA(
  env: Ambiente = process.env,
): ConfiguracaoDaIA {
  const soEstrelas =
    env.MESA10_IA_SO_ESTRELAS?.trim() || SO_ESTRELAS_PROVISORIO;
  if (soEstrelas !== "responder" && soEstrelas !== "ignorar")
    throw new Error('MESA10_IA_SO_ESTRELAS deve ser "responder" ou "ignorar".');
  return {
    modelo: env.MESA10_IA_MODELO?.trim() || MODELO_PADRAO,
    tetoMensalUsd: numero(
      env.MESA10_IA_TETO_MENSAL_USD,
      TETO_MENSAL_PROVISORIO_USD,
      "MESA10_IA_TETO_MENSAL_USD",
    ),
    precoEntradaUsd: numero(
      env.MESA10_IA_PRECO_ENTRADA_USD,
      PRECO_ENTRADA_PADRAO_USD,
      "MESA10_IA_PRECO_ENTRADA_USD",
    ),
    precoSaidaUsd: numero(
      env.MESA10_IA_PRECO_SAIDA_USD,
      PRECO_SAIDA_PADRAO_USD,
      "MESA10_IA_PRECO_SAIDA_USD",
    ),
    soEstrelas,
    tempoLimiteMs: numero(
      env.MESA10_IA_TEMPO_LIMITE_MS,
      20_000,
      "MESA10_IA_TEMPO_LIMITE_MS",
    ),
    maxTokens: 400,
  };
}
