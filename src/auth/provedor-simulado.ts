// Provedor de autenticação SIMULADO, para desenvolvimento e testes (como o Google simulado
// da 02-01). Não envia e-mail: guarda a mensagem numa caixa de entrada em memória, que
// /dev/caixa-de-entrada mostra. Nunca roda em produção (src/auth/escolher.ts).
import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import {
  COOKIE_SIMULADO,
  type PoteDeCookies,
  type ProvedorDeAutenticacao,
  type UsuarioDoProvedor,
} from "./provedor";
import { registrar } from "./registro";

export type MensagemSimulada = {
  para: string;
  assunto: string;
  link: string;
  enviadaEm: Date;
};

type Pendente = {
  email: string;
  nome?: string;
  expira: number;
};

type Sessao = UsuarioDoProvedor & { expira: number };

type Opcoes = {
  agora?: () => number;
  /** Validade da sessão. Padrão: 7 dias. */
  duracaoDaSessaoMs?: number;
  /** Validade do link. Padrão: 1 hora. */
  duracaoDoLinkMs?: number;
};

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;
const UMA_HORA = 60 * 60 * 1000;

/** O mesmo e-mail sempre dá o mesmo id, em formato de UUID (D-009). */
export function idSimulado(email: string): string {
  const h = createHash("sha256")
    .update(`mesa10-simulado:${email}`)
    .digest("hex");
  const variante = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${variante}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export type ProvedorSimulado = ProvedorDeAutenticacao & {
  caixaDeEntrada(): MensagemSimulada[];
};

export function criarProvedorSimulado(opcoes: Opcoes = {}): ProvedorSimulado {
  const agora = opcoes.agora ?? Date.now;
  const duracaoDaSessao = opcoes.duracaoDaSessaoMs ?? SETE_DIAS;
  const duracaoDoLink = opcoes.duracaoDoLinkMs ?? UMA_HORA;
  // Segredo novo a cada processo: reiniciar o servidor encerra as sessões simuladas.
  const segredo = randomBytes(32);
  const pendentes = new Map<string, Pendente>();
  const caixa: MensagemSimulada[] = [];

  const assinar = (corpo: string) =>
    createHmac("sha256", segredo).update(corpo).digest("base64url");

  function lerSessao(pote: PoteDeCookies): Sessao | null {
    const valor = pote.getAll().find((c) => c.name === COOKIE_SIMULADO)?.value;
    const [corpo, assinatura] = (valor ?? "").split(".");
    if (!corpo || !assinatura) return null;
    const esperado = Buffer.from(assinar(corpo));
    const recebido = Buffer.from(assinatura);
    if (
      esperado.length !== recebido.length ||
      !timingSafeEqual(esperado, recebido)
    )
      return null;
    try {
      const sessao = JSON.parse(
        Buffer.from(corpo, "base64url").toString(),
      ) as Sessao;
      return sessao.expira > agora() ? sessao : null;
    } catch {
      return null;
    }
  }

  return {
    tipo: "simulado",

    caixaDeEntrada: () => [...caixa],

    async enviarLink(_pote, { email, nome, urlDeRetorno }) {
      const token = randomBytes(24).toString("base64url");
      pendentes.set(token, { email, nome, expira: agora() + duracaoDoLink });
      const link = new URL(urlDeRetorno);
      link.searchParams.set("token", token);
      caixa.unshift({
        para: email,
        assunto: "Seu link de entrada no Mesa10",
        link: link.toString(),
        enviadaEm: new Date(agora()),
      });
      registrar("link de entrada simulado guardado na caixa de entrada", {
        para: email,
      });
    },

    async confirmar(pote, parametros) {
      const token = parametros.get("token") ?? "";
      const pendente = pendentes.get(token);
      pendentes.delete(token); // cada link vale uma vez
      if (!pendente || pendente.expira <= agora()) return null;
      const usuario: UsuarioDoProvedor = {
        id: idSimulado(pendente.email),
        email: pendente.email,
        nome: pendente.nome,
      };
      const sessao: Sessao = { ...usuario, expira: agora() + duracaoDaSessao };
      const corpo = Buffer.from(JSON.stringify(sessao)).toString("base64url");
      pote.set(COOKIE_SIMULADO, `${corpo}.${assinar(corpo)}`, {
        httpOnly: true,
        // Navegadores aceitam cookie secure em http://localhost (os testes ponta a ponta).
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: Math.floor(duracaoDaSessao / 1000),
      });
      return usuario;
    },

    async usuario(pote) {
      const sessao = lerSessao(pote);
      return sessao
        ? { id: sessao.id, email: sessao.email, nome: sessao.nome }
        : null;
    },

    async sair(pote) {
      pote.set(COOKIE_SIMULADO, "", {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
    },
  };
}
