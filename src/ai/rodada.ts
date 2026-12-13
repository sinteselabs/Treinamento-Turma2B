// Rodada de respostas (UC-02, 03-02 e 03-03): chamada pela mesma agenda da recepção, logo
// depois dela. Gera as respostas das pendentes, até o teto do mês, um limite por rodada e
// um prazo; depois publica no Google as que estão geradas. Falha em uma parte não impede a
// outra. O resumo e o log não têm texto, nome nem e-mail.
import type { ClienteGoogle } from "../google/cliente";
import type { Banco } from "../reviews/gravacao";
import { publicarDoEstabelecimento } from "../reviews/publicacao";
import type { ConfiguracaoDaIA } from "./configuracao";
import { gerarProxima } from "./geracao";
import type { ModeloDeIA } from "./modelo";
import { alertarEquipe, registrarIA } from "./registro";

export type ResumoDasRespostas = {
  geradas: number;
  falhasDeGeracao: number;
  pausadaPeloTeto: boolean;
  publicadas: number;
  jaRespondidas: number;
  falhasDePublicacao: number;
  desconectados: number;
};

export type Limites = {
  /** Gerações por rodada: 50 a 100 avaliações por semana cabem com folga. */
  maximo: number;
  /** Depois deste tempo, não começa nova geração (a rota tem 60 s, a recepção vem antes). */
  prazoMs: number;
};

export const LIMITES_PADRAO: Limites = { maximo: 20, prazoMs: 25_000 };

export async function rodadaDeRespostas(
  banco: Banco,
  modelo: ModeloDeIA,
  google: ClienteGoogle,
  config: ConfiguracaoDaIA,
  agora: () => Date = () => new Date(),
  limites: Limites = LIMITES_PADRAO,
): Promise<ResumoDasRespostas> {
  const resumo: ResumoDasRespostas = {
    geradas: 0,
    falhasDeGeracao: 0,
    pausadaPeloTeto: false,
    publicadas: 0,
    jaRespondidas: 0,
    falhasDePublicacao: 0,
    desconectados: 0,
  };
  const fim = Date.now() + limites.prazoMs;
  try {
    for (let i = 0; i < limites.maximo && Date.now() < fim; i++) {
      const r = await gerarProxima(banco, modelo, config, agora);
      if (r.situacao === "vazia") break;
      if (r.situacao === "teto") {
        resumo.pausadaPeloTeto = true;
        break;
      }
      if (r.situacao === "gerada") resumo.geradas++;
      if (r.situacao === "falhou") resumo.falhasDeGeracao++;
    }
  } catch (erro) {
    alertarEquipe("geração interrompida", {
      erro: erro instanceof Error ? erro.name : "desconhecido",
    });
  }

  const { rows } = await banco.query(
    `select distinct a.estabelecimento_id as id
       from respostas r
       join avaliacoes a on a.id = r.avaliacao_id
       join estabelecimentos e on e.id = a.estabelecimento_id
      where r.situacao = 'gerada' and a.situacao = 'pendente'
        and e.situacao = 'conectado'`,
  );
  for (const { id } of rows) {
    try {
      const r = await publicarDoEstabelecimento(banco, google, id);
      if (r.situacao === "publicado") {
        resumo.publicadas += r.publicadas;
        resumo.jaRespondidas += r.jaRespondidas;
      }
      if (r.situacao === "desconectado") resumo.desconectados++;
      if (r.situacao === "falhou") {
        resumo.publicadas += r.publicadas;
        resumo.falhasDePublicacao++;
        alertarEquipe("publicação falhou", {
          estabelecimento: id,
          motivo: r.motivo,
        });
      }
    } catch (erro) {
      resumo.falhasDePublicacao++;
      alertarEquipe("publicação falhou", {
        estabelecimento: id,
        motivo: erro instanceof Error ? erro.name : "desconhecido",
      });
    }
  }
  registrarIA("rodada de respostas", resumo);
  return resumo;
}
