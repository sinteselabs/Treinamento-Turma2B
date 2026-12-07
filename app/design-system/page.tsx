import type { Metadata } from "next";
import {
  AcessoNegado,
  Botao,
  BotoesDePeriodo,
  Campo,
  CartaoMetrica,
  EscolhaUnica,
  Grafico,
  Logo,
  MensagemDeErro,
  MensagemDeVazio,
  SeletorDeEstabelecimento,
} from "../../src/ui";
import estilos from "./page.module.css";

export const metadata: Metadata = {
  title: "Design system · Mesa10",
  robots: { index: false },
};

// Dados inventados, só para mostrar as peças.
const lojas = [
  { id: "loja-centro", nome: "Restaurante Centro" },
  { id: "loja-praia", nome: "Quiosque da Praia" },
];
const tons = [
  { valor: "cordial", rotulo: "Cordial", descricao: "Próximo e simpático." },
  { valor: "formal", rotulo: "Formal", descricao: "Educado e objetivo." },
];
const estrelas = [5, 4, 3, 2, 1].map((n, i) => ({
  rotulo: `${n} ${n === 1 ? "estrela" : "estrelas"}`,
  valor: [42, 18, 6, 3, 2][i],
}));

/** Vitrine das peças do design system. O teste de acessibilidade (axe) roda aqui. */
export default function DesignSystem() {
  return (
    <main className={estilos.pagina}>
      <Logo />
      <h1>Design system</h1>
      <p className={estilos.aviso}>
        Paleta, fonte e logo provisórias, até a identidade visual (ponto 16).
      </p>

      <section aria-labelledby="sec-logo" className={estilos.secao}>
        <h2 id="sec-logo">Logo</h2>
        <p className={estilos.aviso}>
          O &quot;10&quot; com um garfo e um prato, e a estrela da avaliação.
        </p>
        <div className={estilos.linha}>
          <Logo />
          <Logo comNome={false} />
        </div>
      </section>

      <section aria-labelledby="sec-botoes" className={estilos.secao}>
        <h2 id="sec-botoes">Botões</h2>
        <div className={estilos.linha}>
          <Botao>Salvar</Botao>
          <Botao variante="secundaria">Cancelar</Botao>
          <Botao disabled>Indisponível</Botao>
        </div>
      </section>

      <section aria-labelledby="sec-campos" className={estilos.secao}>
        <h2 id="sec-campos">Campos e seletor</h2>
        <div className={estilos.coluna}>
          <Campo
            id="demo-email"
            rotulo="E-mail"
            type="email"
            dica="Enviaremos o link de entrada para este endereço."
          />
          <Campo
            id="demo-email-erro"
            rotulo="E-mail do convidado"
            type="email"
            defaultValue="pessoa@"
            erro="Digite um e-mail completo, como nome@exemplo.com."
          />
          <SeletorDeEstabelecimento
            estabelecimentos={lojas}
            valorInicial="loja-centro"
          />
        </div>
      </section>

      <section aria-labelledby="sec-escolhas" className={estilos.secao}>
        <h2 id="sec-escolhas">Escolhas</h2>
        <div className={estilos.coluna}>
          <BotoesDePeriodo />
          <EscolhaUnica
            legenda="Tom da IA"
            nome="tom"
            opcoes={tons}
            valorInicial="cordial"
          />
        </div>
      </section>

      <section aria-labelledby="sec-metricas" className={estilos.secao}>
        <h2 id="sec-metricas">Métricas e gráfico</h2>
        <div className={estilos.grade}>
          <CartaoMetrica
            rotulo="Avaliações no período"
            valor="71"
            variacao={{ sentido: "positivo", texto: "12% a mais" }}
          />
          <CartaoMetrica
            rotulo="Nota média"
            valor="4,3"
            variacao={{ sentido: "negativo", texto: "0,2 a menos" }}
          />
          <CartaoMetrica rotulo="Respondidas" valor="68" />
        </div>
        <Grafico
          titulo="Avaliações por estrelas"
          colunaRotulo="Estrelas"
          colunaValor="Avaliações"
          linhas={estrelas}
        />
      </section>

      <section aria-labelledby="sec-mensagens" className={estilos.secao}>
        <h2 id="sec-mensagens">Mensagens</h2>
        <div className={estilos.coluna}>
          <MensagemDeErro>
            Não foi possível carregar as avaliações.
          </MensagemDeErro>
          <MensagemDeVazio titulo="Nenhuma avaliação no período">
            Escolha um período maior ou aguarde novas avaliações.
          </MensagemDeVazio>
        </div>
      </section>

      <section aria-labelledby="sec-acesso" className={estilos.secao}>
        <h2 id="sec-acesso">Tela de acesso negado</h2>
        <div className={estilos.moldura}>
          <AcessoNegado />
        </div>
      </section>
    </main>
  );
}
