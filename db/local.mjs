// Proteção para testes e dados de desenvolvimento: só aceitam banco local.
const HOSTS_LOCAIS = ["127.0.0.1", "localhost", "[::1]"];

/** @param {string} url endereço do PostgreSQL */
export function exigirBancoLocal(url) {
  const { hostname, searchParams } = new URL(url);
  // "?host=" na URL troca o servidor de destino, então também é recusado.
  if (!HOSTS_LOCAIS.includes(hostname) || searchParams.has("host")) {
    throw new Error(`Só roda em banco local (host recebido: ${hostname}).`);
  }
}
