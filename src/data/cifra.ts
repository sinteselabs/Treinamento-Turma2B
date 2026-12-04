// Cifragem da credencial do Google (AES-256-GCM). A chave vem só do ambiente (D-005).
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const VARIAVEL = "MESA10_CHAVE_CREDENCIAL";
const VARIAVEL_ID = "MESA10_CHAVE_CREDENCIAL_ID";
const VARIAVEL_ANTERIORES = "MESA10_CHAVES_ANTERIORES";
const KID = /^[A-Za-z0-9_-]+$/;

function converter(base64: string | undefined, nome: string): Buffer {
  const chave = Buffer.from(base64 ?? "", "base64");
  if (chave.length !== 32) {
    throw new Error(
      `Defina ${nome} com 32 bytes em base64 (veja .env.example).`,
    );
  }
  return chave;
}

function idAtual(): string {
  const kid = process.env[VARIAVEL_ID] || "k1";
  if (!KID.test(kid)) {
    throw new Error(`${VARIAVEL_ID} aceita só letras, números, "_" e "-".`);
  }
  return kid;
}

/** A chave atual cifra; as anteriores ("kid:base64", separadas por vírgula) só abrem. */
function lerChave(kid: string): Buffer {
  if (kid === idAtual()) return converter(process.env[VARIAVEL], VARIAVEL);
  const anterior = (process.env[VARIAVEL_ANTERIORES] ?? "")
    .split(",")
    .map((item) => item.trim().split(":"))
    .find(([id]) => id === kid);
  if (!anterior) throw new Error(`Chave "${kid}" não configurada.`);
  return converter(anterior[1], VARIAVEL_ANTERIORES);
}

/** O contexto amarra o texto cifrado ao seu dono: não abre em outro registro. */
export function cifrar(texto: string, contexto: string): string {
  const iv = randomBytes(12);
  const kid = idAtual();
  const cifra = createCipheriv("aes-256-gcm", lerChave(kid), iv);
  cifra.setAAD(Buffer.from(contexto));
  const dados = Buffer.concat([cifra.update(texto, "utf8"), cifra.final()]);
  const partes = [iv, cifra.getAuthTag(), dados].map((p) =>
    p.toString("base64url"),
  );
  return ["v1", kid, ...partes].join(".");
}

export function decifrar(cifrado: string, contexto: string): string {
  const [versao, kid, ...partes] = cifrado.split(".");
  if (versao !== "v1" || !KID.test(kid ?? "") || partes.length !== 3) {
    throw new Error("Credencial em formato desconhecido.");
  }
  const [iv, selo, dados] = partes.map((p) => Buffer.from(p, "base64url"));
  const cifra = createDecipheriv("aes-256-gcm", lerChave(kid), iv, {
    authTagLength: 16,
  });
  cifra.setAAD(Buffer.from(contexto));
  cifra.setAuthTag(selo);
  return Buffer.concat([cifra.update(dados), cifra.final()]).toString("utf8");
}
