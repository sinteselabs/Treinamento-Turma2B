import estilos from "./Logo.module.css";

/**
 * Logo PROVISÓRIA do Mesa10 (ponto 16): uma mesa vista de cima com o "10".
 * Vetorial, herda a cor primária e escala do ícone à tela cheia.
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
        <rect x="2" y="2" width="28" height="28" rx="7" fill="currentColor" />
        <text
          x="16"
          y="21"
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fill="var(--cor-texto-sobre-primaria)"
          fontFamily="inherit"
        >
          10
        </text>
      </svg>
      {comNome && <span className={estilos.nome}>Mesa10</span>}
    </span>
  );
}
