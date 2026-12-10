// Modelo simulado (03-02): mesmo contrato do real, sem rede, para desenvolver e testar.
// Nenhum teste chama a API da Anthropic. Os testes controlam o cenário: o que responder,
// falhas, demora, e leem os pedidos recebidos para provar o que saiu do sistema.
import {
  ErroDoModelo,
  type ModeloDeIA,
  type PedidoAoModelo,
  type RespostaDoModelo,
  type TipoDeErroDoModelo,
} from "./modelo";

export type CenarioDoModelo = {
  /** Troca a resposta padrão; recebe o pedido. */
  responderCom(fn: (p: PedidoAoModelo) => string): void;
  /** As próximas `vezes` chamadas falham com o tipo dado. */
  falharProximas(tipo: TipoDeErroDoModelo, vezes?: number): void;
  /** Cada chamada demora `ms` milissegundos (passando do tempo limite, vira "demora"). */
  atrasar(ms: number): void;
  /** Os pedidos recebidos, na ordem. */
  readonly pedidos: PedidoAoModelo[];
  reiniciar(): void;
};

export type ModeloSimulado = ModeloDeIA & { cenario: CenarioDoModelo };

/** Resposta padrão: português, pelas estrelas, com [nome]. */
export function respostaPadrao(p: PedidoAoModelo): string {
  const estrelas = Number(/Estrelas: (\d)/.exec(p.mensagem)?.[1] ?? 5);
  return estrelas >= 4
    ? "Olá, [nome]! Muito obrigado pela avaliação. Esperamos você de novo em breve."
    : "Olá, [nome]. Sentimos muito pela experiência e vamos melhorar. Obrigado por avisar.";
}

/** Tokens aproximados: cerca de 4 caracteres por token. */
const tokens = (texto: string) => Math.ceil(texto.length / 4);

export function criarModeloSimulado(): ModeloSimulado {
  let resposta = respostaPadrao;
  let falhas: TipoDeErroDoModelo[] = [];
  let atraso = 0;
  const pedidos: PedidoAoModelo[] = [];

  const cenario: CenarioDoModelo = {
    responderCom: (fn) => void (resposta = fn),
    falharProximas: (tipo, vezes = 1) =>
      void falhas.push(...Array<TipoDeErroDoModelo>(vezes).fill(tipo)),
    atrasar: (ms) => void (atraso = ms),
    pedidos,
    reiniciar() {
      resposta = respostaPadrao;
      falhas = [];
      atraso = 0;
      pedidos.length = 0;
    },
  };

  return {
    cenario,
    async gerar(pedido, { tempoLimiteMs }): Promise<RespostaDoModelo> {
      pedidos.push(structuredClone(pedido));
      if (atraso > 0) {
        await new Promise((r) =>
          setTimeout(r, Math.min(atraso, tempoLimiteMs)),
        );
        if (atraso >= tempoLimiteMs) throw new ErroDoModelo("demora");
      }
      const falha = falhas.shift();
      if (falha) throw new ErroDoModelo(falha, "simulado");
      const texto = resposta(pedido);
      return {
        texto,
        tokensEntrada: tokens(pedido.sistema + pedido.mensagem),
        tokensSaida: tokens(texto),
      };
    },
  };
}
