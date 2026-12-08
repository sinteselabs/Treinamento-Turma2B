import estilos from "./AcessoNegado.module.css";

/** Tela para quem abre algo que o seu papel não permite (por exemplo, convidado em "Tom da IA"). */
export function AcessoNegado({
  motivo = "Seu acesso a este estabelecimento não inclui esta tela.",
  voltarPara = "/",
  textoVoltar = "Voltar ao início",
}: {
  motivo?: string;
  voltarPara?: string;
  textoVoltar?: string;
}) {
  return (
    <section aria-labelledby="acesso-negado-titulo" className={estilos.tela}>
      <h1 id="acesso-negado-titulo">Acesso negado</h1>
      <p>{motivo}</p>
      <p>
        Se você precisa desta tela, peça ao responsável pelo estabelecimento.
      </p>
      <a href={voltarPara} className={estilos.voltar}>
        {textoVoltar}
      </a>
    </section>
  );
}
