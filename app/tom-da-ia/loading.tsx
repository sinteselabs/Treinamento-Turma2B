import { EscolhaUnica } from "../../src/ui";
import estilos from "./tom.module.css";

/** Enquanto a tela carrega, a lista aparece desativada (03-01). */
export default function Carregando() {
  return (
    <main className={estilos.formulario}>
      <h1>Tom da IA</h1>
      <fieldset disabled aria-busy className={estilos.envolve}>
        <EscolhaUnica
          legenda="Tom de voz das respostas"
          nome="tom"
          opcoes={[]}
        />
        <p role="status" className={estilos.dica}>
          Carregando os tons…
        </p>
      </fieldset>
    </main>
  );
}
