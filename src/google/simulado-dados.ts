// Dados iniciais do Google simulado (02-01): um local com uma avaliação nova, uma já
// respondida pelo dono e uma cujo autor mostra o e-mail (que a conversão descarta).
import type { AvaliacaoDoGoogle } from "./conversao";

export const LOCAL_SIMULADO = "accounts/simulada/locations/1";
export const TITULO_SIMULADO = "Restaurante Simulado";

export function dadosIniciais(agora: Date): Map<string, AvaliacaoDoGoogle[]> {
  const horasAtras = (h: number) =>
    new Date(agora.getTime() - h * 3_600_000).toISOString();
  return new Map([
    [
      LOCAL_SIMULADO,
      [
        {
          reviewId: "sim-1",
          reviewer: { displayName: "Ana Souza" },
          starRating: "FIVE",
          comment: "Comida ótima e atendimento rápido.",
          createTime: horasAtras(2),
        },
        {
          reviewId: "sim-2",
          reviewer: { displayName: "Bruno Lima" },
          starRating: "TWO",
          comment: "Demorou muito para chegar.",
          createTime: horasAtras(30),
          reviewReply: {
            comment: "Sentimos muito, Bruno.",
            updateTime: horasAtras(28),
          },
        },
        {
          reviewId: "sim-3",
          reviewer: {
            displayName: "carla@exemplo.com",
            email: "carla@exemplo.com",
          },
          starRating: "FOUR",
          comment: "Bom, mas o som estava alto.",
          createTime: horasAtras(50),
        },
      ],
    ],
  ]);
}
