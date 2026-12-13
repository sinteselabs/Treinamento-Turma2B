// Google simulado (02-01): mesmo contrato do real, em memória, para desenvolver e testar
// enquanto o acesso à API não é aprovado (D-001). Os testes controlam os cenários por
// `cenario`: avaliações novas, paginação, resposta do dono, revogação, falha e lentidão.
//
// Para a tela de consentimento simulada (#11, não criada aqui): `enderecoDeConsentimento`
// aponta para CONSENTIMENTO_SIMULADO com `state` e `redirect_uri`. A rota deve redirecionar
// para `redirect_uri?code=CODIGO_SIMULADO&state=<state>`. `trocarCodigo` aceita só
// CODIGO_SIMULADO e devolve tokens "simulado-acesso-<n>" e TOKEN_DE_RENOVACAO_SIMULADO.
import type {
  Avaliacao,
  ClienteGoogle,
  ReferenciaDeAvaliacao,
  RespostaDoDono,
} from "./cliente";
import {
  converterAvaliacoes,
  converterResposta,
  dataDeAlteracao,
  type AvaliacaoDoGoogle,
} from "./conversao";
import { ErroGoogle, type TipoDeErroGoogle } from "./erros";
import {
  dadosIniciais,
  LOCAL_SIMULADO,
  TITULO_SIMULADO,
} from "./simulado-dados";

export { LOCAL_SIMULADO, TITULO_SIMULADO };
export const CONSENTIMENTO_SIMULADO = "/dev/google/consentimento";
export const CODIGO_SIMULADO = "simulado-codigo";
export const TOKEN_DE_RENOVACAO_SIMULADO = "simulado-renovacao";
/** Id (`sub`) do usuário Google simulado que autoriza (D-019). */
export const USUARIO_GOOGLE_SIMULADO = "100000000000000000001";

export type FalhaSimulada = Exclude<TipoDeErroGoogle, "inesperado">;

export type CenarioDoGoogle = {
  /** Acrescenta uma avaliação ao local, no formato do Google. */
  adicionarAvaliacao(
    g: Partial<AvaliacaoDoGoogle> & { reviewId: string },
    local?: string,
  ): void;
  /** O dono responde direto no Google. */
  responderComoDono(ref: ReferenciaDeAvaliacao, texto: string): void;
  /** O dono revoga o acesso: toda chamada passa a falhar com credencial revogada. */
  revogar(): void;
  /** As próximas `vezes` chamadas falham com o tipo dado. */
  falharProximas(tipo: FalhaSimulada, vezes?: number): void;
  /** Cada chamada demora `ms` milissegundos. */
  atrasar(ms: number): void;
  definirTamanhoDaPagina(n: number): void;
  /** A conta deixa de ter perfis no Google Business Profile (02-02). */
  removerLocais(): void;
  /**
   * Tokens de renovação revogados pelo Mesa10 (05-02). Como no Google real, revogar
   * desfaz a autorização da conta inteira (o simulado tem uma só): toda chamada passa a
   * falhar até uma nova autorização (`trocarCodigo`), que volta a valer (#56).
   */
  revogacoes(): string[];
  /** Volta ao estado inicial. */
  reiniciar(): void;
};

export type ClienteGoogleSimulado = ClienteGoogle & {
  cenario: CenarioDoGoogle;
};

export function criarGoogleSimulado(
  opcoes: { semDados?: boolean; agora?: () => Date } = {},
): ClienteGoogleSimulado {
  const agora = opcoes.agora ?? (() => new Date());
  let locais = new Map<string, AvaliacaoDoGoogle[]>();
  let revogado = false;
  let falhas: FalhaSimulada[] = [];
  let atraso = 0;
  let tamanhoDaPagina = 50;
  let emitidos = 0;
  const acessosValidos = new Set<string>();
  const revogacoes: string[] = [];
  /** A revogação veio do Mesa10 (`revogar`): uma nova autorização a desfaz. */
  let reautorizavel = false;

  function reiniciar() {
    locais = opcoes.semDados
      ? new Map([[LOCAL_SIMULADO, []]])
      : dadosIniciais(agora());
    revogado = false;
    falhas = [];
    atraso = 0;
    tamanhoDaPagina = 50;
    acessosValidos.clear();
    revogacoes.length = 0;
    reautorizavel = false;
  }
  reiniciar();

  /** Passo comum a toda chamada: lentidão, falha programada e credencial. */
  async function chamada(acesso?: string): Promise<void> {
    if (atraso > 0) await new Promise((r) => setTimeout(r, atraso));
    const falha = falhas.shift();
    if (falha) throw new ErroGoogle(falha, "simulado");
    if (revogado || (acesso !== undefined && !acessosValidos.has(acesso)))
      throw new ErroGoogle("credencial-revogada", "simulado", 401);
  }

  function novoAcesso() {
    const acesso = `simulado-acesso-${++emitidos}`;
    acessosValidos.add(acesso);
    return { acesso, expiraEm: new Date(agora().getTime() + 3_600_000) };
  }

  function doLocal(local: string): AvaliacaoDoGoogle[] {
    const lista = locais.get(local);
    if (!lista) throw new ErroGoogle("nao-encontrado", "simulado", 404);
    return lista;
  }

  function buscar({
    local,
    avaliacao,
  }: ReferenciaDeAvaliacao): AvaliacaoDoGoogle {
    const g = doLocal(local).find((a) => a.reviewId === avaliacao);
    if (!g) throw new ErroGoogle("nao-encontrado", "simulado", 404);
    return g;
  }

  const cenario: CenarioDoGoogle = {
    adicionarAvaliacao(g, local = LOCAL_SIMULADO) {
      const lista = locais.get(local) ?? [];
      lista.push({
        starRating: "FIVE",
        createTime: agora().toISOString(),
        ...g,
      });
      locais.set(local, lista);
    },
    responderComoDono(ref, texto) {
      buscar(ref).reviewReply = {
        comment: texto,
        updateTime: agora().toISOString(),
      };
    },
    revogar: () => {
      revogado = true;
      reautorizavel = false;
    },
    falharProximas: (tipo, vezes = 1) =>
      void falhas.push(...Array<FalhaSimulada>(vezes).fill(tipo)),
    atrasar: (ms) => void (atraso = ms),
    definirTamanhoDaPagina: (n) => void (tamanhoDaPagina = n),
    removerLocais: () => void (locais = new Map()),
    revogacoes: () => [...revogacoes],
    reiniciar,
  };

  return {
    cenario,

    enderecoDeConsentimento({ state, redirectUri }) {
      const q = new URLSearchParams({ state, redirect_uri: redirectUri });
      return `${CONSENTIMENTO_SIMULADO}?${q.toString()}`;
    },

    async trocarCodigo({ codigo }) {
      // O dono autorizou de novo depois de o Mesa10 revogar: a conta volta a valer.
      if (reautorizavel && codigo === CODIGO_SIMULADO) {
        revogado = false;
        reautorizavel = false;
      }
      await chamada();
      if (codigo !== CODIGO_SIMULADO)
        throw new ErroGoogle(
          "credencial-revogada",
          "simulado: código inválido",
          400,
        );
      return {
        ...novoAcesso(),
        renovacao: TOKEN_DE_RENOVACAO_SIMULADO,
        usuarioGoogle: USUARIO_GOOGLE_SIMULADO,
      };
    },

    async renovarAcesso(renovacao) {
      await chamada();
      if (renovacao !== TOKEN_DE_RENOVACAO_SIMULADO)
        throw new ErroGoogle("credencial-revogada", "simulado", 400);
      return novoAcesso();
    },

    async revogar(renovacao) {
      await new Promise((r) => setTimeout(r, atraso));
      revogacoes.push(renovacao);
      revogado = true;
      reautorizavel = true;
    },

    async listarLocais(acesso) {
      await chamada(acesso);
      return [...locais.keys()].map((id, i) => ({
        id,
        titulo: i === 0 ? TITULO_SIMULADO : `${TITULO_SIMULADO} ${i + 1}`,
      }));
    },

    async listarAvaliacoes(acesso, { local, desde, pagina }) {
      await chamada(acesso);
      const ordenadas = doLocal(local)
        .filter((g) => dataDeAlteracao(g) >= desde)
        .sort(
          (a, b) => dataDeAlteracao(b).getTime() - dataDeAlteracao(a).getTime(),
        );
      const inicio = pagina ? Number(pagina) : 0;
      const fim = inicio + tamanhoDaPagina;
      const daPagina = ordenadas.slice(inicio, fim);
      const avaliacoes: Avaliacao[] = converterAvaliacoes(daPagina);
      return {
        avaliacoes,
        listadas: daPagina.filter((g) => new Date(g.createTime) >= desde)
          .length,
        proximaPagina: fim < ordenadas.length ? String(fim) : null,
      };
    },

    async lerResposta(acesso, ref): Promise<RespostaDoDono | null> {
      await chamada(acesso);
      return converterResposta(buscar(ref).reviewReply);
    },

    async publicarResposta(acesso, { texto, ...ref }) {
      await chamada(acesso);
      const g = buscar(ref);
      g.reviewReply = { comment: texto, updateTime: agora().toISOString() };
      return converterResposta(g.reviewReply)!;
    },
  };
}
