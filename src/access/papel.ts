// Papel de um usuário num estabelecimento. Arquivo só de tipos, sem dependências, para a UI
// não importar src/access/exigirAcesso.ts, que fala com o banco.
export type Papel = "root" | "convidado";
