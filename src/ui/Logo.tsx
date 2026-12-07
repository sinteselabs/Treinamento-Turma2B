import estilos from "./Logo.module.css";

/**
 * Logo PROVISÓRIA do Mesa10 (ponto 16). A marca escreve "10" com um garfo (o 1) e um
 * prato visto de cima (o 0), com uma estrela no prato: restaurante e nota máxima.
 * Vetorial: escala do ícone à tela cheia. O fundo herda a cor primária; o traço usa
 * a cor de texto sobre a primária. O ícone da aba (app/icon.svg) repete este desenho.
 */
export function Logo({ comNome = true }: { comNome?: boolean }) {
  return (
    <span className={estilos.logo}>
      <svg
        viewBox="0 0 32 32"
        className={estilos.marca}
        role="img"
        aria-label={comNome ? undefined : "Mesa10"}
        aria-hidden={comNome ? true : undefined}
        focusable="false"
      >
        <rect width="32" height="32" rx="8" fill="currentColor" />
        <g
          fill="none"
          stroke="var(--cor-texto-sobre-primaria)"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* garfo: o "1" */}
          <path
            d="M8.5 7.5v4q0 2.5 2 2.5t2-2.5v-4M10.5 7.5v4M10.5 14v10.5"
            strokeWidth="1.6"
          />
          {/* prato: o "0" */}
          <circle cx="21" cy="16" r="6.6" strokeWidth="2.2" />
        </g>
        {/* estrela: a avaliação */}
        <path
          d="M21 12.9l.76 2.05 2.19.09-1.71 1.36.58 2.11L21 17.3l-1.82 1.21.58-2.11-1.71-1.36 2.19-.09z"
          fill="var(--cor-texto-sobre-primaria)"
        />
      </svg>
      {comNome && (
        <span className={estilos.nome}>
          Mesa<span className={estilos.destaque}>10</span>
        </span>
      )}
    </span>
  );
}
