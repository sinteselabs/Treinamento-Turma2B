import { ROTA_DE_RETORNO } from "../../../../src/establishments/conexao";

/**
 * O `redirect_uri` da tela simulada só pode ser a rota de retorno do próprio Mesa10
 * (mesma origem), sem parâmetros: não há redirecionamento aberto. Devolve o endereço
 * ou null.
 */
export function retornoPermitido(
  endereco: unknown,
  origem: string,
): string | null {
  if (typeof endereco !== "string") return null;
  try {
    const url = new URL(endereco, origem);
    return url.origin === new URL(origem).origin &&
      url.pathname === ROTA_DE_RETORNO &&
      !url.search &&
      !url.hash
      ? url.href
      : null;
  } catch {
    return null;
  }
}
