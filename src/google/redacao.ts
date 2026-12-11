// Redação centralizada (02-01): tokens e segredos do Google nunca saem em log nem em
// mensagem de erro. Todo texto que sai do módulo passa por `redigir`, e o log também pela
// limpeza de dados pessoais (05-02, #26).
import { limparDadosPessoais, mascararEmail } from "../logs/limpeza";

const OCULTO = "[oculto]";

/** Formatos conhecidos de tokens e segredos do Google. */
const FORMATOS: RegExp[] = [
  /ya29\.[\w.-]+/g, // token de acesso
  /1\/\/[\w.-]+/g, // token de renovação
  /GOCSPX-[\w-]+/g, // segredo do cliente OAuth
];

/** Valores após um prefixo sensível: o prefixo (grupo 1) fica, o valor some. */
const PREFIXOS: RegExp[] = [
  /\b(Bearer\s+)[\w.~+/=-]+/gi,
  /\b((?:access_token|refresh_token|id_token|client_secret|code)["']?\s*[:=]\s*["']?)[^\s"'&,}]+/gi,
];

/** Nomes de campos cujo valor nunca é mostrado. */
const CAMPOS_SENSIVEIS =
  /token|secret|segredo|senha|password|code|codigo|acesso|renovacao|authorization/i;

/** Valores exatos conhecidos (tokens em uso, segredo do cliente), os mais recentes. */
const conhecidos = new Set<string>();
const MAXIMO_DE_CONHECIDOS = 1000;

/** Registra um valor a ser sempre ocultado, mesmo sem formato conhecido. */
export function ocultarSempre(valor: string | undefined): void {
  if (!valor || valor.length < 6) return;
  conhecidos.delete(valor);
  conhecidos.add(valor);
  if (conhecidos.size > MAXIMO_DE_CONHECIDOS) {
    conhecidos.delete(conhecidos.values().next().value as string);
  }
}

/** Troca tokens e segredos por "[oculto]" em um texto. */
export function redigir(texto: string): string {
  let r = texto;
  for (const valor of conhecidos) r = r.split(valor).join(OCULTO);
  for (const padrao of FORMATOS) r = r.replace(padrao, OCULTO);
  for (const padrao of PREFIXOS) r = r.replace(padrao, `$1${OCULTO}`);
  return r;
}

/** Redige qualquer valor, inclusive objetos e listas; campos sensíveis viram "[oculto]". */
export function redigirValor(valor: unknown): unknown {
  if (typeof valor === "string") return redigir(valor);
  if (Array.isArray(valor)) return valor.map(redigirValor);
  if (valor && typeof valor === "object") {
    return Object.fromEntries(
      Object.entries(valor).map(([k, v]) => [
        k,
        CAMPOS_SENSIVEIS.test(k) ? OCULTO : redigirValor(v),
      ]),
    );
  }
  return valor;
}

export type Saida = (linha: string) => void;

/** Única saída de log do módulo do Google, sempre redigida. */
export function registrar(
  evento: string,
  dados?: Record<string, unknown>,
  saida: Saida = (linha) => console.info(linha),
): void {
  const corpo = dados
    ? ` ${JSON.stringify(limparDadosPessoais(redigirValor(dados)))}`
    : "";
  saida(`[mesa10:google] ${mascararEmail(redigir(evento))}${corpo}`);
}
