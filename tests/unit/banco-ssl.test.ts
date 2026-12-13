// Conexão com o Supabase (#64, docs/deploy.md, "Migrações"): no `pg` 8, `sslmode=require`
// sozinho confere o certificado contra as autoridades do Node, que não conhecem a CA do
// Supabase. A URL documentada, com `uselibpqcompat=true`, cifra sem conferir. Se uma
// atualização do `pg` mudar isso, este teste avisa antes do deploy.
import pg from "pg";
import { describe, expect, it } from "vitest";

const ssl = (consulta: string) =>
  new pg.Client({ connectionString: `postgres://u:s@h:5432/d?${consulta}` })
    .ssl;

describe("URL do Supabase (docs/deploy.md)", () => {
  it("a URL documentada cifra sem conferir o certificado", () => {
    expect(ssl("sslmode=require&uselibpqcompat=true")).toEqual({
      rejectUnauthorized: false,
    });
  });

  it("sslmode=require sozinho confere o certificado (falharia no Supabase)", () => {
    const comum = ssl("sslmode=require");
    expect(comum).toBeTruthy();
    expect(comum).not.toHaveProperty("rejectUnauthorized", false);
  });
});
