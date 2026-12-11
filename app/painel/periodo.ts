// O período do Painel vem do endereço: ?periodo=<recorte>, ou ?periodo=personalizado&de=&ate=.
import {
  ehRecorte,
  periodoFixo,
  periodoPersonalizado,
  type Periodo,
  type Recorte,
} from "../../src/metrics/periodo";

export type Escolha = Recorte | "personalizado";

export const OPCOES: { valor: Escolha; rotulo: string }[] = [
  { valor: "este-mes", rotulo: "Este mês" },
  { valor: "mes-passado", rotulo: "Mês passado" },
  { valor: "dois-meses-atras", rotulo: "Dois meses atrás" },
  { valor: "total", rotulo: "Total" },
  { valor: "personalizado", rotulo: "Personalizado" },
];

export type Parametros = { [chave: string]: string | string[] | undefined };

export type PeriodoDaTela = {
  escolha: Escolha;
  /** O que foi digitado no personalizado, para continuar no campo. */
  de: string;
  ate: string;
} & (
  { periodo: Periodo; erro?: undefined } | { periodo?: undefined; erro: string }
);

const texto = (v: string | string[] | undefined) =>
  typeof v === "string" ? v : "";

// Anos como 0000 ou 9999 passam pelo módulo de métricas e quebram a consulta.
const anoPlausivel = (dia: string) => (/^(19|20)\d\d-/.test(dia) ? dia : "");

/** Sem período no endereço, ou com um desconhecido, vale "este mês" (deduzido). */
export function lerPeriodo(
  parametros: Parametros,
  agora: Date = new Date(),
): PeriodoDaTela {
  const pedido = texto(parametros.periodo);
  if (pedido !== "personalizado") {
    const escolha = ehRecorte(pedido) ? pedido : "este-mes";
    return { escolha, de: "", ate: "", periodo: periodoFixo(escolha, agora) };
  }
  const de = texto(parametros.de);
  const ate = texto(parametros.ate);
  const base = { escolha: "personalizado" as const, de, ate };
  const lido = periodoPersonalizado(anoPlausivel(de), anoPlausivel(ate));
  return lido.ok
    ? { ...base, periodo: lido.periodo }
    : { ...base, erro: lido.mensagem };
}
