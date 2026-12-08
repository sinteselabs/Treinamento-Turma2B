// O `state` do OAuth (02-02): proteção contra CSRF no retorno do Google. Só o hash vai
// para o banco (D-013); o state em claro vai ao Google e volta no endereço de retorno.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** 32 bytes aleatórios em base64url (43 caracteres). */
const FORMATO = /^[A-Za-z0-9_-]{43}$/;

export function hashDoState(state: string): string {
  return createHash("sha256").update(state, "utf8").digest("hex");
}

export function novoState(): { state: string; hash: string } {
  const state = randomBytes(32).toString("base64url");
  return { state, hash: hashDoState(state) };
}

/** O state devolvido pelo Google confere com o hash guardado. Ausente ou malformado não confere. */
export function stateConfere(
  state: string | null | undefined,
  hashGuardado: string | null | undefined,
): boolean {
  if (!state || !hashGuardado || !FORMATO.test(state)) return false;
  const recebido = Buffer.from(hashDoState(state), "hex");
  const guardado = Buffer.from(hashGuardado, "hex");
  return (
    recebido.length === guardado.length && timingSafeEqual(recebido, guardado)
  );
}
