// Cifragem da credencial do Google (AES-256-GCM). A chave vem só do ambiente (D-005).
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const VARIAVEL = "MESA10_CHAVE_CREDENCIAL";

function lerChave(): Buffer {
  const chave = Buffer.from(process.env[VARIAVEL] ?? "", "base64");
  if (chave.length !== 32) {
    throw new Error(
      `Defina ${VARIAVEL} com 32 bytes em base64 (veja .env.example).`,
    );
  }
  return chave;
}

/** O contexto amarra o texto cifrado ao seu dono: não abre em outro registro. */
export function cifrar(texto: string, contexto: string): string {
  const iv = randomBytes(12);
  const cifra = createCipheriv("aes-256-gcm", lerChave(), iv);
  cifra.setAAD(Buffer.from(contexto));
  const dados = Buffer.concat([cifra.update(texto, "utf8"), cifra.final()]);
  const partes = [iv, cifra.getAuthTag(), dados].map((p) =>
    p.toString("base64url"),
  );
  return ["v1", ...partes].join(".");
}

export function decifrar(cifrado: string, contexto: string): string {
  const [versao, ...partes] = cifrado.split(".");
  if (versao !== "v1" || partes.length !== 3) {
    throw new Error("Credencial em formato desconhecido.");
  }
  const [iv, selo, dados] = partes.map((p) => Buffer.from(p, "base64url"));
  const cifra = createDecipheriv("aes-256-gcm", lerChave(), iv, {
    authTagLength: 16,
  });
  cifra.setAAD(Buffer.from(contexto));
  cifra.setAuthTag(selo);
  return Buffer.concat([cifra.update(dados), cifra.final()]).toString("utf8");
}
