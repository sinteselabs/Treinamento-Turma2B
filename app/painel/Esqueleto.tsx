import estilos from "./painel.module.css";

/** Espaço reservado dos cartões enquanto as métricas são calculadas. */
export function Esqueleto() {
  return (
    <div role="status" className={estilos.resultado}>
      <p className="so-leitor">Carregando as métricas…</p>
      <div aria-hidden="true" className={estilos.cartoes}>
        {[1, 2, 3, 4].map((n) => (
          <div key={n} data-esqueleto className={estilos.reservado} />
        ))}
      </div>
    </div>
  );
}
