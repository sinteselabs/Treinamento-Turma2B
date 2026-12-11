import type { Aumento } from "../../src/metrics/aumentos";
import type { Metricas } from "../../src/metrics/metricas";
import { CartaoMetrica } from "../../src/ui/CartaoMetrica";
import { Grafico } from "../../src/ui/Grafico";
import { MensagemDeVazio } from "../../src/ui/MensagemDeVazio";
import { diaCompleto, diaCurto, numero } from "./formato";
import estilos from "./painel.module.css";

const TIPOS = {
  positivas: { rotulo: "Positivo", icone: "★", classe: estilos.positivo },
  negativas: { rotulo: "Negativo", icone: "!", classe: estilos.negativo },
};

/** Cartões, gráfico de estrelas e lista de aumentos de um período já calculado. */
export function VisaoDasMetricas({
  metricas,
  aumentos,
}: {
  metricas: Metricas;
  aumentos: Aumento[];
}) {
  const { periodo, total, porEstrela } = metricas;
  return (
    <div className={estilos.resultado}>
      <h2 className="so-leitor">Métricas do período</h2>
      <p className={estilos.suave}>
        De {diaCompleto(periodo.de)} a {diaCompleto(periodo.ate)}
      </p>
      <div className={estilos.cartoes}>
        <CartaoMetrica rotulo="Total de comentários" valor={numero(total)} />
        <CartaoMetrica
          rotulo="Respondidos"
          valor={numero(metricas.respondidas)}
        />
        <CartaoMetrica
          rotulo="Média por dia"
          valor={numero(metricas.mediaPorDia)}
        />
        <CartaoMetrica
          rotulo="Média por mês"
          valor={numero(metricas.mediaPorMes)}
        />
      </div>
      <Grafico
        titulo="Estrelas por comentário"
        colunaRotulo="Estrelas"
        colunaValor="Comentários"
        linhas={([1, 2, 3, 4, 5] as const).map((n) => ({
          rotulo: n === 1 ? "1 estrela" : `${n} estrelas`,
          valor: porEstrela[n],
        }))}
      />
      <section aria-labelledby="aumentos-titulo">
        <h2 id="aumentos-titulo">Períodos com aumento drástico</h2>
        {aumentos.length === 0 ? (
          <MensagemDeVazio
            titulo={
              total === 0
                ? "Não houve avaliações ou aumentos no período."
                : "Não houve aumentos no período."
            }
          />
        ) : (
          <ul className={estilos.aumentos}>
            {aumentos.map(({ tipo, de, ate, aMais }) => (
              <li key={`${tipo}-${de}`} className={estilos.aumento}>
                <span className={`${estilos.tipo} ${TIPOS[tipo].classe}`}>
                  <span aria-hidden="true">{TIPOS[tipo].icone} </span>
                  {TIPOS[tipo].rotulo}
                </span>
                <span>
                  {de === ate
                    ? `em ${diaCurto(de)}`
                    : `de ${diaCurto(de)} a ${diaCurto(ate)}`}
                </span>
                <strong>+{numero(aMais)} avaliações</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
