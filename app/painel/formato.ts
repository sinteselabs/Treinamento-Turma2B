// Como o Painel escreve números, dias e horas.
import { FUSO } from "../../src/metrics/periodo";

const NUMERO = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const DATA = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const HORA = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  hour: "2-digit",
  minute: "2-digit",
});

export const numero = (valor: number) => NUMERO.format(valor);

/** "2026-12-03" vira "03/12". */
export const diaCurto = (dia: string) => `${dia.slice(8)}/${dia.slice(5, 7)}`;

/** "2026-12-03" vira "03/12/2026". */
export const diaCompleto = (dia: string) =>
  `${diaCurto(dia)}/${dia.slice(0, 4)}`;

export const dataEHora = (instante: Date) =>
  `${DATA.format(instante)} às ${HORA.format(instante)}`;
