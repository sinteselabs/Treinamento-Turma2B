// O que fazer com o perfil escolhido (02-02): criar o estabelecimento, reconectá-lo
// (#12) ou recusar. Pura, sem banco, para ser testada sozinha.

/** O estabelecimento que já usa o perfil do Google, se houver. */
export type EstabelecimentoExistente = {
  id: string;
  situacao: "conectado" | "desconectado";
  /** Id do root do estabelecimento (D-008: sempre existe). */
  rootId: string | null;
};

export type Acao =
  /** Perfil livre: cria estabelecimento, credencial e acesso root. */
  | "criar"
  /** Perfil do próprio dono, já conectado: nada a fazer (por exemplo, envio duplo). */
  | "ja-registrado"
  /** Perfil do próprio dono, desconectado: troca a credencial (#12). */
  | "reconectar"
  /** Perfil registrado por outra conta: recusa. */
  | "de-outra-conta"
  /** Reconexão pedida, mas o perfil escolhido não é o do estabelecimento: recusa. */
  | "outro-perfil";

/**
 * @param alvoId o estabelecimento que o dono pediu para reconectar, quando pediu
 *   (`?reconectar=<id>`): o perfil escolhido tem de ser o dele.
 */
export function escolherAcao(
  existente: EstabelecimentoExistente | null,
  usuarioId: string,
  alvoId?: string | null,
): Acao {
  if (alvoId && existente?.id.toLowerCase() !== alvoId.toLowerCase())
    return "outro-perfil";
  if (!existente) return "criar";
  if (existente.rootId !== usuarioId) return "de-outra-conta";
  return existente.situacao === "desconectado" ? "reconectar" : "ja-registrado";
}
