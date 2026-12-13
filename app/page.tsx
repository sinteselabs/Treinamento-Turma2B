import { EstruturaPublica, LINKS_DE_ACESSO } from "../src/ui";

export default function Home() {
  return (
    <EstruturaPublica navegacao={LINKS_DE_ACESSO}>
      <h1>Mesa10</h1>
      <p>
        As avaliações do Google do seu estabelecimento num só lugar, respondidas
        com IA, e as métricas para acompanhar.
      </p>
    </EstruturaPublica>
  );
}
