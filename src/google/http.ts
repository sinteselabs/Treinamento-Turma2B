// Pedidos HTTP ao Google com `fetch` nativo (D-012): converte erros nos tipos próprios,
// registra só dados redigidos e percorre listagens paginadas.
import { erroDaResposta, erroDeRede } from "./erros";
import { ocultarSempre, registrar } from "./redacao";

export function criarHttp(buscar: typeof fetch) {
  async function pedir<T>(
    url: string,
    init: RequestInit,
    operacao: string,
  ): Promise<T> {
    let resposta: Response;
    try {
      resposta = await buscar(url, init);
    } catch {
      registrar("falha de rede", { operacao });
      throw erroDeRede();
    }
    const corpo: unknown = await resposta.json().catch(() => null);
    if (!resposta.ok) {
      const erro = erroDaResposta(resposta.status, corpo);
      registrar("erro do Google", {
        operacao,
        tipo: erro.tipo,
        status: resposta.status,
      });
      throw erro;
    }
    return corpo as T;
  }

  /** Pedido autenticado com o token de acesso, que passa a ser sempre ocultado. */
  function comToken(token: string, init: RequestInit = {}): RequestInit {
    ocultarSempre(token);
    return {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    };
  }

  /** Junta todas as páginas de uma listagem do Google. */
  async function todasAsPaginas<T>(
    url: string,
    acesso: string,
    campo: string,
    extra: Record<string, string> = {},
  ): Promise<T[]> {
    const itens: T[] = [];
    let pageToken: string | undefined;
    do {
      const u = new URL(url);
      for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
      if (pageToken) u.searchParams.set("pageToken", pageToken);
      const r = await pedir<Record<string, unknown>>(
        u.toString(),
        comToken(acesso),
        "listar",
      );
      itens.push(...((r[campo] as T[] | undefined) ?? []));
      pageToken = (r.nextPageToken as string | undefined) || undefined;
    } while (pageToken);
    return itens;
  }

  return { pedir, comToken, todasAsPaginas };
}
