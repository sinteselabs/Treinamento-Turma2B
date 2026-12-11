// Publicação das respostas no Google (03-03, #18). Para cada resposta "gerada" de uma
// avaliação pendente, troca [nome] pelo primeiro nome do autor, confere no Google se a
// avaliação já tem resposta e só então publica; a avaliação passa a "respondida".
// Usa a mesma trava da recepção (02-04): nunca duas leituras ou publicações ao mesmo tempo
// no mesmo estabelecimento. Uma falha do Google deixa a resposta guardada para a próxima
// rodada; uma publicação que deu certo no Google mas não foi gravada aqui é reconhecida
// pelo texto na rodada seguinte, sem publicar duas vezes.
import { primeiroNome, trocarNome } from "../ai/nome";
import type { ClienteGoogle } from "../google/cliente";
import { ErroGoogle } from "../google/erros";
import { registrar } from "../google/redacao";
import type { Banco } from "./gravacao";
import { acessoDoEstabelecimento, marcarDesconectado } from "./importacao";
import { destravar, travar } from "./trava";

export type ResultadoDaPublicacao =
  | { situacao: "publicado"; publicadas: number; jaRespondidas: number }
  | { situacao: "ocupado" | "desconectado" }
  | { situacao: "falhou"; motivo: string; publicadas: number };

/** Publicada: guarda o texto publicado (já com o nome) e a avaliação vira respondida. */
async function marcarPublicada(banco: Banco, resposta: string, texto: string) {
  await banco.query(
    `with r as (update respostas set situacao = 'publicada', texto = $2
                 where id = $1 returning avaliacao_id)
     update avaliacoes set situacao = 'respondida', ia_gerando_ate = null
      where id in (select avaliacao_id from r)`,
    [resposta, texto],
  );
}

/** O dono respondeu antes no Google: a resposta da IA nunca é publicada por cima. */
async function marcarDoDono(banco: Banco, resposta: string) {
  await banco.query(
    `with r as (update respostas set situacao = 'falha' where id = $1 returning avaliacao_id)
     update avaliacoes set situacao = 'respondida', respondida_pelo_dono = true
      where id in (select avaliacao_id from r)`,
    [resposta],
  );
}

/** A avaliação não existe mais no Google: sai de "pendente" para não ficar presa na fila. */
async function marcarSumida(banco: Banco, resposta: string) {
  await banco.query(
    `with r as (update respostas set situacao = 'falha' where id = $1 returning avaliacao_id)
     update avaliacoes set situacao = 'antiga', ia_gerando_ate = null
      where id in (select avaliacao_id from r)`,
    [resposta],
  );
}

export async function publicarDoEstabelecimento(
  banco: Banco,
  google: ClienteGoogle,
  id: string,
): Promise<ResultadoDaPublicacao> {
  const vence = await travar(banco, id);
  if (!vence) return { situacao: "ocupado" };
  let publicadas = 0;
  let jaRespondidas = 0;
  try {
    const { rows } = await banco.query(
      `select e.perfil_google as local, r.id, r.texto, a.id_google, a.nome_autor
         from respostas r
         join avaliacoes a on a.id = r.avaliacao_id
         join estabelecimentos e on e.id = a.estabelecimento_id
        where e.id = $1 and e.situacao = 'conectado'
          and r.situacao = 'gerada' and a.situacao = 'pendente'
        order by a.data, a.id`,
      [id],
    );
    if (rows.length === 0)
      return { situacao: "publicado", publicadas, jaRespondidas };
    const acesso = await acessoDoEstabelecimento(banco, google, id);
    if (!acesso)
      return { situacao: "falhou", motivo: "sem-credencial", publicadas };
    for (const r of rows) {
      // O nome entra só aqui, no momento de publicar.
      const texto = trocarNome(r.texto, primeiroNome(r.nome_autor));
      const ref = { local: r.local, avaliacao: r.id_google };
      try {
        const existente = await google.lerResposta(acesso, ref);
        if (existente?.texto.trim() === texto.trim()) {
          // Publicada numa rodada anterior que não chegou a gravar: só grava.
          await marcarPublicada(banco, r.id, texto);
          publicadas++;
        } else if (existente) {
          await marcarDoDono(banco, r.id);
          jaRespondidas++;
        } else {
          await google.publicarResposta(acesso, { ...ref, texto });
          await marcarPublicada(banco, r.id, texto);
          publicadas++;
        }
      } catch (erro) {
        if (!(erro instanceof ErroGoogle) || erro.tipo !== "nao-encontrado")
          throw erro;
        // A avaliação sumiu do Google: não há onde publicar. A resposta fecha como "falha" e
        // a avaliação sai da fila e da contagem de pendentes, sem nova tentativa (#51).
        await marcarSumida(banco, r.id);
        registrar("avaliação sumiu do Google", { estabelecimento: id });
      }
    }
    return { situacao: "publicado", publicadas, jaRespondidas };
  } catch (erro) {
    if (!(erro instanceof ErroGoogle)) throw erro;
    if (erro.tipo === "credencial-revogada") {
      await marcarDesconectado(banco, id);
      registrar("estabelecimento desconectado", { estabelecimento: id });
      return { situacao: "desconectado" };
    }
    // O resto fica "gerada" e é tentado na próxima rodada.
    return { situacao: "falhou", motivo: erro.tipo, publicadas };
  } finally {
    await destravar(banco, id, vence);
  }
}
