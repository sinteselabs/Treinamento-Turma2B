import { banco } from "../../src/data/banco";
import {
  calcularAumentos,
  primeiroDiaAvaliado,
} from "../../src/metrics/aumentos";
import { calcularMetricas } from "../../src/metrics/metricas";
import type { Periodo } from "../../src/metrics/periodo";
import { VisaoDasMetricas } from "./VisaoDasMetricas";

/** Calcula na hora; as duas consultas conferem o acesso ao estabelecimento. */
export async function Metricas({
  usuarioId,
  estabelecimentoId,
  periodo,
  agora,
}: {
  usuarioId: string;
  estabelecimentoId: string;
  periodo: Periodo;
  agora: Date;
}) {
  const [metricas, aumentos] = await Promise.all([
    calcularMetricas(banco(), usuarioId, estabelecimentoId, periodo),
    calcularAumentos(banco(), usuarioId, estabelecimentoId, periodo, agora),
  ]);
  return (
    <VisaoDasMetricas
      metricas={metricas}
      aumentos={aumentos}
      avaliadoDesde={primeiroDiaAvaliado(agora)}
    />
  );
}
