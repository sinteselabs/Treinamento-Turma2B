// Cifragem da credencial do Google (AES-256-GCM). A chave vem só do ambiente (D-005).
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const VARIAVEL = "MESA10_CHAVE_CREDENCIAL";
const VARIAVEL_ID = "MESA10_CHAVE_CREDENCIAL_ID";
const VARIAVEL_ANTERIORES = "MESA10_CHAVES_ANTERIORES";
const KID = /^[A-Za-z0-9_-]{1,32}$/;
// Igual ao check de credenciais_google.segredo_cifrado (db/migrations/0003).
const FORMATO =
  /^v1\.[A-Za-z0-9_-]{1,32}\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]+$/;

/** Aceita só 32 bytes em base64 canônico e recusa a chave toda zerada. */
function converter(base64: string | undefined, nome: string): Buffer {
  const texto = base64 ?? "";
  const chave = Buffer.from(texto, "base64");
  if (chave.length !== 32 || chave.toString("base64") !== texto) {
    throw new Error(
      `Defina ${nome} com 32 bytes em base64 (veja .env.example).`,
    );
  }
  if (chave.every((byte) => byte === 0)) {
    throw new Error(`${nome} não pode ser uma chave toda zerada.`);
  }
  return chave;
}

function validarKid(kid: string, nome: string): string {
  if (!KID.test(kid)) {
    throw new Error(
      `${nome} aceita de 1 a 32 caracteres: letras, números, "_" e "-".`,
    );
  }
  return kid;
}

function idAtual(): string {
  return validarKid(process.env[VARIAVEL_ID] || "k1", VARIAVEL_ID);
}

/** Lê "kid:base64" separados por vírgula; recusa a lista inteira se um item estiver malformado. */
function chavesAnteriores(): Map<string, Buffer> {
  const texto = (process.env[VARIAVEL_ANTERIORES] ?? "").trim();
  const chaves = new Map<string, Buffer>();
  if (!texto) return chaves;
  for (const item of texto.split(",")) {
    const partes = item.trim().split(":");
    if (partes.length !== 2) {
      throw new Error(
        `${VARIAVEL_ANTERIORES} deve ter itens "kid:base64" separados por vírgula.`,
      );
    }
    const kid = validarKid(partes[0], VARIAVEL_ANTERIORES);
    if (chaves.has(kid)) {
      throw new Error(`${VARIAVEL_ANTERIORES} repete o kid "${kid}".`);
    }
    chaves.set(kid, converter(partes[1], VARIAVEL_ANTERIORES));
  }
  return chaves;
}

/** A chave atual cifra; as anteriores só abrem. */
function lerChave(kid: string): Buffer {
  if (kid === idAtual()) return converter(process.env[VARIAVEL], VARIAVEL);
  const anterior = chavesAnteriores().get(kid);
  if (!anterior) throw new Error(`Chave "${kid}" não configurada.`);
  return anterior;
}

/** Amarra o texto cifrado à versão, à chave e ao dono. O kid não tem ".", então não há ambiguidade. */
function aad(kid: string, contexto: string): Buffer {
  return Buffer.from(`v1.${kid}.${contexto}`);
}

/** O contexto amarra o texto cifrado ao seu dono: não abre em outro registro. */
export function cifrar(texto: string, contexto: string): string {
  const iv = randomBytes(12);
  const kid = idAtual();
  const cifra = createCipheriv("aes-256-gcm", lerChave(kid), iv);
  cifra.setAAD(aad(kid, contexto));
  const dados = Buffer.concat([cifra.update(texto, "utf8"), cifra.final()]);
  const partes = [iv, cifra.getAuthTag(), dados].map((p) =>
    p.toString("base64url"),
  );
  return ["v1", kid, ...partes].join(".");
}

export function decifrar(cifrado: string, contexto: string): string {
  if (!FORMATO.test(cifrado)) {
    throw new Error("Credencial em formato desconhecido.");
  }
  const [, kid, ...partes] = cifrado.split(".");
  const [iv, selo, dados] = partes.map((p) => Buffer.from(p, "base64url"));
  const cifra = createDecipheriv("aes-256-gcm", lerChave(kid), iv, {
    authTagLength: 16,
  });
  cifra.setAAD(aad(kid, contexto));
  cifra.setAuthTag(selo);
  return Buffer.concat([cifra.update(dados), cifra.final()]).toString("utf8");
}
