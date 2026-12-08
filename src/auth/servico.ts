// Regras de "Entrar e criar conta" (01-04), sem depender do Next: recebe o banco, o
// provedor e os cookies. As rotas de app/ só chamam estas funções.
import { ROTAS } from "../ui/menu";
import {
  ErroDoProvedor,
  type PoteDeCookies,
  type ProvedorDeAutenticacao,
} from "./provedor";
import { mascararEmail, registrar } from "./registro";
import {
  buscarUsuarioPorEmail,
  buscarUsuarioPorId,
  criarUsuario,
  estabelecimentosDoUsuario,
  type Banco,
} from "./usuarios";
import {
  normalizarEmail,
  temErros,
  validarEntrada,
  type ErrosDeEntrada,
  type Modo,
} from "./validacao";

export const ROTA_ENTRAR = "/entrar";
export const ROTA_CONFIRMAR = "/auth/confirmar";

export type ResultadoDoPedido =
  | { ok: true; emailMascarado: string }
  | {
      ok: false;
      erros: ErrosDeEntrada;
      /** Criar conta com e-mail que já tem conta: a tela leva a Entrar. */
      contaExiste?: boolean;
      /** Entrar com e-mail sem conta: a tela leva a Criar conta. */
      semConta?: boolean;
    };

/** Valida, confere a conta e pede ao provedor o link de entrada. */
export async function pedirLink(
  banco: Banco,
  provedor: ProvedorDeAutenticacao,
  pote: PoteDeCookies,
  pedido: { modo: Modo; nome: string; email: string; origem: string },
): Promise<ResultadoDoPedido> {
  const erros = validarEntrada(pedido.modo, pedido);
  if (temErros(erros)) return { ok: false, erros };

  const email = normalizarEmail(pedido.email);
  const nome = pedido.nome.trim();
  const existente = await buscarUsuarioPorEmail(banco, email);

  if (pedido.modo === "criar" && existente) {
    return {
      ok: false,
      contaExiste: true,
      erros: { email: "Este e-mail já tem conta. Use Entrar." },
    };
  }
  if (pedido.modo === "entrar" && !existente) {
    return {
      ok: false,
      semConta: true,
      erros: { email: "Não há conta com este e-mail. Crie uma conta." },
    };
  }

  try {
    await provedor.enviarLink(pote, {
      email,
      criarConta: pedido.modo === "criar",
      nome: pedido.modo === "criar" ? nome : undefined,
      urlDeRetorno: new URL(ROTA_CONFIRMAR, pedido.origem).toString(),
    });
  } catch (erro) {
    const limite = erro instanceof ErroDoProvedor && erro.motivo === "limite";
    return {
      ok: false,
      erros: {
        geral: limite
          ? "Muitos pedidos de link agora. Tente de novo em alguns minutos."
          : "Não foi possível enviar o link agora. Tente de novo em alguns minutos.",
      },
    };
  }
  return { ok: true, emailMascarado: mascararEmail(email) };
}

export type ResultadoDaConfirmacao =
  | { ok: true; usuarioId: string; destino: string }
  | { ok: false; motivo: "link-invalido" | "sem-conta" | "conta-divergente" };

/**
 * Abre a sessão pelo link e garante o registro em usuarios (D-009). Quem já tem
 * estabelecimento vai ao Painel; quem não tem, a "Registrar estabelecimento".
 */
export async function concluirEntrada(
  banco: Banco,
  provedor: ProvedorDeAutenticacao,
  pote: PoteDeCookies,
  parametros: URLSearchParams,
): Promise<ResultadoDaConfirmacao> {
  const doProvedor = await provedor.confirmar(pote, parametros);
  if (!doProvedor) return { ok: false, motivo: "link-invalido" };

  const email = normalizarEmail(doProvedor.email);
  const recusar = async (motivo: "sem-conta" | "conta-divergente") => {
    registrar("entrada recusada", { motivo, email });
    await provedor.sair(pote);
    return { ok: false as const, motivo };
  };

  if (!(await buscarUsuarioPorId(banco, doProvedor.id))) {
    if (await buscarUsuarioPorEmail(banco, email)) {
      return recusar("conta-divergente");
    }
    // O nome vem do provedor (user_metadata no Supabase): passa pela mesma validação do
    // formulário. Sem nome válido, não há conta a criar.
    const nome = (doProvedor.nome ?? "").trim();
    if (validarEntrada("criar", { nome, email }).nome) {
      return recusar("sem-conta");
    }
    if (await criarUsuario(banco, { id: doProvedor.id, nome, email })) {
      registrar("conta criada", { email });
    } else if (!(await buscarUsuarioPorId(banco, doProvedor.id))) {
      // Não gravou e o id não existe: o e-mail ganhou conta com outro id no meio.
      return recusar("conta-divergente");
    }
  }

  const lojas = await estabelecimentosDoUsuario(banco, doProvedor.id);
  return {
    ok: true,
    usuarioId: doProvedor.id,
    destino: lojas.length > 0 ? ROTAS.painel : ROTAS.registrarEstabelecimento,
  };
}
