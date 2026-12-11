// Troca de [nome] pelo primeiro nome do autor (03-03). Só acontece no momento de publicar:
// a resposta gerada é guardada com o marcador, e o nome nunca vai ao modelo (D-005).
import { MARCADOR_DE_NOME } from "./pedido";

/** Mínimo de letras para um pedaço do nome ser usável: uma inicial ("J.") não serve. */
const MINIMO_DE_LETRAS = 2;

/** Tratamentos que vêm antes do nome ("Dr. João"): não são o nome e são pulados (#50). */
const TRATAMENTOS = new Set([
  "dr",
  "dra",
  "doutor",
  "doutora",
  "sr",
  "sra",
  "srta",
  "senhor",
  "senhora",
  "dona",
  "prof",
  "profa",
  "professor",
  "professora",
]);

function ehTratamento(pedaco: string): boolean {
  const semAcento = pedaco.normalize("NFD").replace(/\p{M}/gu, "");
  return TRATAMENTOS.has(semAcento.toLowerCase());
}

function arrumar(nome: string): string {
  // MARIA ou maria viram Maria; um nome já com maiúsculas e minúsculas fica como está.
  if (nome !== nome.toUpperCase() && nome !== nome.toLowerCase()) return nome;
  return nome.charAt(0).toUpperCase() + nome.slice(1).toLowerCase();
}

/**
 * O primeiro nome utilizável do nome exibido no Google, ou null. Sem emoji, símbolos ou
 * números; um e-mail nunca vira nome (seria publicar um dado pessoal). Um tratamento
 * antes do nome ("Dr.", "Sra.") é pulado; se só houver o tratamento, não há nome.
 */
export function primeiroNome(nomeExibido: string | null): string | null {
  if (!nomeExibido || nomeExibido.includes("@")) return null;
  for (const pedaco of nomeExibido.trim().split(/\s+/)) {
    const limpo = pedaco
      .replace(/[^\p{L}\p{M}'’-]/gu, "")
      .replace(/^['’-]+|['’-]+$/g, "");
    const letras = limpo.match(/\p{L}/gu)?.length ?? 0;
    if (letras >= MINIMO_DE_LETRAS && !ehTratamento(limpo))
      return arrumar(limpo);
  }
  return null;
}

/**
 * Troca [nome] pelo nome. Sem nome, tira o marcador e arruma a frase: "Olá, [nome]!" vira
 * "Olá!", "Obrigado, [nome], pela visita" vira "Obrigado pela visita" e "[nome], adoramos"
 * vira "Adoramos".
 */
export function trocarNome(texto: string, nome: string | null): string {
  if (nome) return texto.replaceAll(MARCADOR_DE_NOME, nome);
  return texto
    .replace(/,\s*\[nome\]\s*,\s*/g, " ")
    .replace(/[ \t]*,?[ \t]*\[nome\](?=[ \t]*([.!?;:]|$))/gm, "")
    .replace(
      /(^|[.!?]\s+)\[nome\]\s*[,!]?\s*(\p{L})/gmu,
      (_, antes: string, letra: string) => antes + letra.toUpperCase(),
    )
    .replace(/[ \t]*\[nome\][ \t]*/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([,.!?;:])/g, "$1")
    .replace(/^[ \t]*[,;:][ \t]*/gm, "")
    .trim();
}
