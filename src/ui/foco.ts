"use client";

import { useCallback, useEffect, useRef } from "react";

// Ordem de preferência: o primeiro campo com erro, o erro geral e, por fim, o aviso de sucesso.
const ALVOS = ['[aria-invalid="true"]', '[role="alert"]', '[role="status"]'];
const FOCAVEL = "input, select, textarea, button, a[href]";

/**
 * Leva o foco ao resultado de um envio (WCAG 2.4.3 e 4.1.3). Os formulários voltam com uma
 * versão nova a cada resposta e o botão apertado some ou fica desativado enquanto envia: sem
 * isso, o foco cairia no começo da página. O leitor de tela lê o que recebe o foco.
 * `versao` é a do estado do formulário: zero antes do primeiro envio, quando nada acontece.
 * Devolve a referência da área onde procurar (o formulário ou o que o envolve).
 */
export function useFocoNoResultado(versao: number) {
  const area = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const raiz = area.current;
    if (versao === 0 || !raiz) return;
    for (const seletor of ALVOS) {
      const alvo = raiz.matches(seletor)
        ? raiz
        : raiz.querySelector<HTMLElement>(seletor);
      if (!alvo) continue;
      // Uma mensagem não recebe foco pelo Tab; com tabindex -1, recebe pelo código.
      if (!alvo.matches(FOCAVEL)) alvo.setAttribute("tabindex", "-1");
      alvo.focus();
      return;
    }
  }, [versao]);
  return useCallback((elemento: HTMLElement | null) => {
    area.current = elemento;
  }, []);
}
