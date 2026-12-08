// Textos da tela "Registrar estabelecimento" para cada recusa (02-02). Nenhum repete
// token, código ou resposta do Google.
import type { MotivoDaConexao } from "./conexao";
import type { MotivoDoRegistro } from "./registro";

export type Motivo = MotivoDaConexao | MotivoDoRegistro | "sem-perfil";

const DE_NOVO = "Nada foi registrado. Conecte com o Google de novo.";

export const MENSAGENS: Record<Motivo, string> = {
  "acesso-falhou": `O acesso ao Google falhou. ${DE_NOVO}`,
  "state-invalido": `Não foi possível confirmar que a autorização veio desta sessão. ${DE_NOVO}`,
  expirada: `A conexão com o Google expirou. ${DE_NOVO}`,
  "sem-perfil":
    "Esta conta do Google não tem perfil no Google Business Profile, e o perfil é obrigatório para registrar o estabelecimento. Nada foi registrado. Crie o perfil no Google ou conecte outra conta.",
  "perfil-de-outra-conta":
    "Este perfil do Google já foi registrado por outra conta do Mesa10. Nada foi registrado. Peça um convite a quem registrou.",
  "perfil-desconhecido": "Escolha um dos perfis da lista.",
  "perfil-diferente":
    "Este não é o perfil do Google do estabelecimento a reconectar. Nada mudou. Escolha o perfil do estabelecimento ou conecte a conta do Google que o administra.",
  "reconexao-negada":
    "Só o root do estabelecimento pode reconectá-lo ao Google. Nada mudou.",
};

/** A mensagem do motivo vindo do endereço; desconhecido não mostra nada. */
export function mensagemDoMotivo(motivo: unknown): string | undefined {
  return typeof motivo === "string" && Object.hasOwn(MENSAGENS, motivo)
    ? MENSAGENS[motivo as Motivo]
    : undefined;
}
